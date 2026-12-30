const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const {performance} = require("node:perf_hooks");

const Logger = require("../../Logger");

const LOG_DIRECTORY = "/userdata/logs/app/data";
const LOG_FILE_REGEX = /^(data\.\d{8}-\d{6}\.log)(\.gz)?$/;
const BOOT_ID_PATH = "/proc/sys/kernel/random/boot_id";

const POLL_INTERVAL = 60 * 1000; // ms
// The robot logs the flow rate every five minutes even if it doesn't change
const NO_DATA_WARNING_DELAY = 60 * 60 * 1000; // ms
const MAX_READ_ATTEMPTS = 3;

const FLOW_MARKER = "water_pump_flow:";
const FLOW_LINE_REGEX = /^[A-Z]\d{4} (\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)\s.*\bwater_pump_flow:(\d+)(?:->(\d+))?/;
const SECONDS_PER_DAY = 24 * 60 * 60;
// While the pump runs, the rate changes every few seconds. A longer gap means that something is missing in between
const MAX_READING_GAP = 120; // seconds

// The flow rate seems to be in ml/min, but reads higher than what leaves the clean water tank.
// Weighing the tank before and after a mop wash gave 368 g where the reported rate adds up to 417 ml
const CALIBRATION_FACTOR = 0.88;

/**
 * Estimates how much water the dock has used.
 *
 * The dock measures the flow rate of its clean water pump, but nothing on the robot adds it up or offers it via the
 * cloud protocol. It does end up in a log file with timestamps, so this reads what was added to that log every now
 * and then and does the math.
 *
 * The position in the log is stored together with the total. Since it only matters where the last counted water was,
 * there's no need to write anything to the flash as long as no water flows.
 */
class MideaWaterUsageTracker {
    /**
     * @param {object} options
     * @param {{get: () => any, set: (value: any) => void}} options.store
     * @param {string} [options.logDirectory]
     * @param {() => string} [options.getBootId]
     */
    constructor(options) {
        this.store = options.store;
        this.logDirectory = options.logDirectory ?? LOG_DIRECTORY;
        this.getBootId = options.getBootId ?? (() => {
            return fs.readFileSync(BOOT_ID_PATH).toString().trim();
        });

        const stored = this.store.get() ?? {};

        /** @private raw sum of flow rate * seconds / 60. The calibration is applied on output so that it can be refined */
        this.rawTotal = stored.rawTotal ?? 0;
        /** @private rawTotal at the start of the current or most recent job */
        this.rawTotalAtJobStart = stored.rawTotalAtJobStart ?? 0;
        /** @private */
        this.lastJobStatistics = stored.lastJobStatistics ?? {};
        /** @private @type {{bootId: string, file: string, offset: number}|undefined} */
        this.position = stored.position;
        /** @private @type {{timeOfDay: number, rate: number}|undefined} */
        this.lastReading = stored.lastReading;

        /** @private */
        this.readAttempts = 0;
        /** @private */
        this.lastDataTimestamp = performance.now(); // Unlike Date.now(), not affected by the robot setting its clock
        /** @private */
        this.noDataWarningLogged = false;
        /** @private @type {string|undefined} */
        this.lastErrorMessage = undefined;
        /** @private @type {Promise<void>|undefined} */
        this.pendingUpdate = undefined;
        /** @private @type {NodeJS.Timeout|undefined} */
        this.pollTimeout = undefined;
        /** @private */
        this.stopped = true;
    }

    start() {
        this.stopped = false;

        this.poll();
    }

    async stop() {
        this.stopped = true;
        clearTimeout(this.pollTimeout);

        await this.pendingUpdate;
    }

    /**
     * @private
     */
    poll() {
        this.update().finally(() => {
            if (!this.stopped) {
                this.pollTimeout = setTimeout(() => {
                    this.poll();
                }, POLL_INTERVAL);
            }
        });
    }

    /**
     * @returns {number} ml
     */
    getTotal() {
        return Math.round(this.rawTotal * CALIBRATION_FACTOR);
    }

    /**
     * @returns {number} ml since the start of the current or most recent job
     */
    getCurrent() {
        return Math.round((this.rawTotal - this.rawTotalAtJobStart) * CALIBRATION_FACTOR);
    }

    /**
     * The robot resets the time and area of a job when the next one starts, which happens before the first mop wash
     *
     * @param {{time?: number, area?: number}} jobStatistics
     */
    async handleJobStatistics(jobStatistics) {
        const previous = this.lastJobStatistics;
        this.lastJobStatistics = {
            time: jobStatistics.time ?? previous.time,
            area: jobStatistics.area ?? previous.area
        };

        if (this.lastJobStatistics.time < previous.time || this.lastJobStatistics.area < previous.area) {
            await this.pendingUpdate;
            await this.update(); // Whatever has been logged up to now still belongs to the previous job

            this.rawTotalAtJobStart = this.rawTotal;
            this.persist();
        }
    }

    /**
     * Reads everything that was logged since the last time
     *
     * @returns {Promise<void>}
     */
    update() {
        if (!this.pendingUpdate) {
            this.pendingUpdate = this.readNewLogEntries().catch(e => {
                // The same thing going wrong every minute shouldn't fill the log
                Logger[e.message === this.lastErrorMessage ? "debug" : "warn"]("Error while reading the dock's water flow rate", e);
                this.lastErrorMessage = e.message;
            }).finally(() => {
                this.pendingUpdate = undefined;
            });
        }

        return this.pendingUpdate;
    }

    /**
     * @private
     */
    async readNewLogEntries() {
        const bootId = this.getBootId();
        const files = await this.listLogFiles();
        const rawTotalBefore = this.rawTotal;

        let startIndex = 0;
        if (this.position?.bootId === bootId) {
            const previousFile = this.position.file;

            // If that file is gone, it has been rotated out, meaning that all that are left are newer
            startIndex = Math.max(0, files.findIndex(file => {
                return file.name === previousFile;
            }));
        } else {
            // The logs are gone after a reboot
            this.lastReading = undefined;
        }

        for (const file of files.slice(startIndex)) {
            const isKnown = this.position?.bootId === bootId && this.position.file === file.name;
            const offset = isKnown ? this.position.offset : 0;
            let result;

            try {
                result = await this.readFlowReadings(file.path, offset);
            } catch (e) {
                // Might've just been compressed or deleted
                this.readAttempts++;

                if (this.readAttempts < MAX_READ_ATTEMPTS) {
                    Logger.debug(`Could not read ${file.path}. Trying again later`, e);
                    break;
                }

                Logger.warn(`Could not read ${file.path}. Skipping it`, e);
                result = {readings: [], endOffset: offset};
            }

            this.readAttempts = 0;
            result.readings.forEach(reading => {
                this.addReading(reading);
            });
            this.position = {bootId: bootId, file: file.name, offset: result.endOffset};
        }

        if (this.rawTotal !== rawTotalBefore) {
            this.persist();
        }

        if (performance.now() - this.lastDataTimestamp > NO_DATA_WARNING_DELAY && !this.noDataWarningLogged) {
            this.noDataWarningLogged = true;
            Logger.warn(`Found no water flow rate in ${this.logDirectory} for a while. The water usage statistics won't increase`);
        }
    }

    /**
     * @private
     * @returns {Promise<Array<{name: string, path: string}>>} oldest first
     */
    async listLogFiles() {
        const files = new Map();

        for (const entry of (await fs.promises.readdir(this.logDirectory)).sort()) {
            const match = LOG_FILE_REGEX.exec(entry);

            // While a file is being compressed, there can be both. As the uncompressed one sorts first, it wins
            if (match && !files.has(match[1])) {
                files.set(match[1], {name: match[1], path: path.join(this.logDirectory, entry)});
            }
        }

        return [...files.values()];
    }

    /**
     * @private
     * @param {string} filePath
     * @param {number} offset into the uncompressed data
     * @returns {Promise<{readings: Array<{timeOfDay: number, rate: number, previousRate: number|undefined}>, endOffset: number}>}
     */
    async readFlowReadings(filePath, offset) {
        const readings = [];
        const isCompressed = filePath.endsWith(".gz");
        const input = fs.createReadStream(filePath, {start: isCompressed ? 0 : offset});
        let bytesToSkip = isCompressed ? offset : 0;
        let endOffset = offset;
        let remainder = Buffer.alloc(0);

        const handleChunk = (chunk) => {
            if (bytesToSkip >= chunk.length) {
                bytesToSkip -= chunk.length;

                return;
            }

            const data = Buffer.concat([remainder, chunk.subarray(bytesToSkip)]);
            bytesToSkip = 0;

            // The last line might not be fully written yet
            const end = data.lastIndexOf("\n") + 1;
            remainder = data.subarray(end);
            endOffset += end;

            let markerIndex = data.indexOf(FLOW_MARKER);
            while (markerIndex !== -1 && markerIndex < end) {
                const lineStart = data.lastIndexOf("\n", markerIndex) + 1;
                const lineEnd = data.indexOf("\n", markerIndex);
                const reading = MideaWaterUsageTracker.PARSE_LINE(data.toString("latin1", lineStart, lineEnd));

                if (reading) {
                    readings.push(reading);
                }

                markerIndex = data.indexOf(FLOW_MARKER, lineEnd);
            }
        };

        if (isCompressed) {
            const gunzip = zlib.createGunzip();
            input.on("error", (e) => {
                gunzip.destroy(e);
            });

            for await (const chunk of input.pipe(gunzip)) {
                handleChunk(chunk);
            }
        } else {
            for await (const chunk of input) {
                handleChunk(chunk);
            }
        }

        return {readings: readings, endOffset: endOffset};
    }

    /**
     * @private
     * @param {{timeOfDay: number, rate: number, previousRate: number|undefined}} reading
     */
    addReading(reading) {
        if (this.lastReading) {
            // The log has no year, and the clock jumps when the robot gets the time from the network. Comparing only
            // the time of day handles midnight and new year, and leaves jumps of either direction as an overly long gap
            const gap = (reading.timeOfDay - this.lastReading.timeOfDay + SECONDS_PER_DAY) % SECONDS_PER_DAY;

            if (gap <= MAX_READING_GAP) {
                this.rawTotal += (reading.previousRate ?? this.lastReading.rate) * gap / 60;
            }
        }

        this.lastReading = {timeOfDay: reading.timeOfDay, rate: reading.rate};
        this.lastDataTimestamp = performance.now();
        this.noDataWarningLogged = false;
    }

    /**
     * @private
     */
    persist() {
        this.store.set({
            rawTotal: this.rawTotal,
            rawTotalAtJobStart: this.rawTotalAtJobStart,
            lastJobStatistics: this.lastJobStatistics,
            position: this.position,
            lastReading: this.lastReading
        });
    }

    /**
     * @param {string} line
     * @returns {{timeOfDay: number, rate: number, previousRate: number|undefined}|undefined}
     */
    static PARSE_LINE(line) {
        const match = FLOW_LINE_REGEX.exec(line);

        if (!match) {
            return undefined;
        }

        const isChange = match[5] !== undefined;

        return {
            timeOfDay: parseInt(match[1]) * 3600 + parseInt(match[2]) * 60 + parseFloat(match[3]),
            rate: parseInt(isChange ? match[5] : match[4]),
            previousRate: isChange ? parseInt(match[4]) : undefined
        };
    }
}

module.exports = MideaWaterUsageTracker;
