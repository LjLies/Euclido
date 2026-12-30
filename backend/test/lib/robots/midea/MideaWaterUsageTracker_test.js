const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const {afterEach, beforeEach, describe, it} = require("node:test");

const MideaWaterUsageTracker = require("../../../../lib/robots/midea/MideaWaterUsageTracker");

const LOG = fs.readFileSync(path.join(__dirname, "res/water_flow.log")).toString();
const LINES = LOG.split("\n");
const RAW_TOTAL = 1461.4; // five mop washes: 200.9 + 277.1 + 279.7 + 286.4 + 417.3
const ROBOT_FILLS = 4; // all but the last wash fill the robot's own tank for 30 seconds
const FILE = "data.20261230-124000.log";
const NEXT_FILE = "data.20261230-131000.log";

describe("MideaWaterUsageTracker", () => {
    let directory;
    let stored;
    let storeCount;
    let bootId;

    const createTracker = () => {
        return new MideaWaterUsageTracker({
            store: {
                get: () => {
                    return stored;
                },
                set: (value) => {
                    stored = structuredClone(value);
                    storeCount++;
                }
            },
            logDirectory: directory,
            getBootId: () => {
                return bootId;
            }
        });
    };
    const write = (file, content) => {
        fs.writeFileSync(path.join(directory, file), content);
    };
    const append = (file, content) => {
        fs.appendFileSync(path.join(directory, file), content);
    };
    const assertRaw = (tracker, expected) => {
        assert.ok(Math.abs(tracker.rawTotal - expected) < 0.1, `Expected ${tracker.rawTotal} to be about ${expected}`);
    };

    beforeEach(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), "water-usage-"));
        stored = undefined;
        storeCount = 0;
        bootId = "a";
    });

    afterEach(() => {
        fs.rmSync(directory, {recursive: true});
    });

    it("parses changes and snapshots", () => {
        assert.deepStrictEqual(
            MideaWaterUsageTracker.PARSE_LINE("I1230 12:47:51.494099   673] [Data] _procStationWashData - water_pump_flow:247->255"),
            {timeOfDay: 46071.494099, key: "water_pump_flow", value: 255, previousValue: 247}
        );
        assert.deepStrictEqual(
            MideaWaterUsageTracker.PARSE_LINE("I1018 21:31:53.056891   617] [Data] water_pump_flow:0 "),
            {timeOfDay: 77513.056891, key: "water_pump_flow", value: 0, previousValue: undefined}
        );
        assert.strictEqual(MideaWaterUsageTracker.PARSE_LINE("garbage water_pump_flow:12"), undefined);
    });

    it("sums up a real log", async () => {
        write(FILE, LOG);

        const tracker = createTracker();
        await tracker.update();

        assertRaw(tracker, RAW_TOTAL);
        assert.ok(Math.abs(tracker.getTotal() - (RAW_TOTAL * 0.88 + ROBOT_FILLS * 33)) < 1);
        assert.strictEqual(storeCount, 1);
    });

    it("counts everything once when reading in pieces and restarting in between", async () => {
        write(FILE, "");

        const pieceSize = 1009; // cuts through lines
        for (let i = 0; i < LOG.length; i += pieceSize) {
            append(FILE, LOG.slice(i, i + pieceSize));
            await createTracker().update();
        }

        assertRaw(createTracker(), RAW_TOTAL);
        assert.ok(Math.abs(createTracker().robotFillTotal - ROBOT_FILLS * 30) < 0.5);
    });

    it("follows rotation, including into a file that has been compressed since", async () => {
        const first = LINES.slice(0, 100).join("\n") + "\n";
        const second = LINES.slice(100, 150).join("\n") + "\n";
        const third = LINES.slice(150).join("\n");

        write(FILE, first);
        const tracker = createTracker();
        await tracker.update();

        fs.rmSync(path.join(directory, FILE));
        write(FILE + ".gz", zlib.gzipSync(first + second));
        write(NEXT_FILE, third);
        fs.symlinkSync(NEXT_FILE, path.join(directory, "data.INFO"));

        await tracker.update();
        await tracker.update();

        assertRaw(tracker, RAW_TOTAL);
    });

    it("continues when the last read file is gone", async () => {
        write(FILE, "I1230 12:00:00.000000   673] [Data] water_pump_flow:0 \n");
        const tracker = createTracker();
        await tracker.update();

        fs.rmSync(path.join(directory, FILE));
        write(NEXT_FILE, LOG);
        await tracker.update();

        assertRaw(tracker, RAW_TOTAL);
    });

    it("starts over with the log files after a reboot, even if they have the same name", async () => {
        write(FILE, LOG);
        await createTracker().update();

        bootId = "b";
        const tracker = createTracker();
        await tracker.update();

        assertRaw(tracker, RAW_TOTAL * 2);
    });

    it("does not store anything while no water flows", async () => {
        write(FILE, "I1230 12:00:00.000000   673] [Data] water_pump_flow:0 \nI1230 12:05:00.000000   673] [Data] water_pump_flow:0 \n");

        const tracker = createTracker();
        await tracker.update();

        assert.strictEqual(tracker.getTotal(), 0);
        assert.strictEqual(storeCount, 0);
    });

    it("handles midnight, new year and clock jumps", async () => {
        write(FILE, [
            "I1231 23:59:50.000000   673] [Data] _procStationWashData - water_pump_flow:0->300",
            "I0101 00:00:10.000000   673] [Data] _procStationWashData - water_pump_flow:300->0", // 100
            "I0816 14:49:14.000000   673] [Data] _procStationWashData - water_pump_flow:0->300",
            "I1019 01:03:21.000000   673] [Data] _procStationWashData - water_pump_flow:300->240", // clock set
            "I1019 01:03:31.000000   673] [Data] _procStationWashData - water_pump_flow:240->120", // 40
            "I1019 01:03:21.000000   673] [Data] _procStationWashData - water_pump_flow:120->0", // clock set back
        ].join("\n") + "\n");

        const tracker = createTracker();
        await tracker.update();

        assertRaw(tracker, 140);
    });

    it("skips a broken file after a few attempts", async () => {
        write(FILE + ".gz", "not gzip");
        write(NEXT_FILE, LOG);

        const tracker = createTracker();
        await tracker.update();
        await tracker.update();
        assertRaw(tracker, 0);

        await tracker.update();
        assertRaw(tracker, RAW_TOTAL);
    });

    it("tolerates a missing log directory", async () => {
        const tracker = createTracker();
        tracker.logDirectory = path.join(directory, "nope");

        await tracker.update();

        assert.strictEqual(tracker.getTotal(), 0);
    });

    it("matches the scale within 4%", async () => {
        const washes = fs.readFileSync(path.join(__dirname, "res/water_weighed.log")).toString().split(/^# (\d+) g.*\n/m).slice(1);
        let weighedTotal = 0;
        let estimatedTotal = 0;

        for (let i = 0; i < washes.length; i += 2) {
            const weighed = parseInt(washes[i]);
            write(FILE, washes[i + 1]);
            stored = undefined;

            const tracker = createTracker();
            await tracker.update();

            assert.ok(
                Math.abs(tracker.getTotal() - weighed) / weighed < 0.04,
                `Expected ${tracker.getTotal()} to be about ${weighed}`
            );
            weighedTotal += weighed;
            estimatedTotal += tracker.getTotal();
        }

        assert.strictEqual(washes.length, 12);
        assert.ok(Math.abs(estimatedTotal - weighedTotal) / weighedTotal < 0.01);
    });

    it("includes the wash before a job, but not the ones after the previous one", async () => {
        const washes = fs.readFileSync(path.join(__dirname, "res/water_weighed.log")).toString().split(/^# .*\n/m).slice(1);
        const [endOfJob, preWash, manualWash, selfCleaning, nextPreWash] = washes;

        write(FILE, endOfJob);
        const tracker = createTracker();
        await tracker.handleJobStatistics({time: 30, area: 40});

        append(FILE, preWash);
        await tracker.handleJobStatistics({time: 0, area: 0}); // only now that the robot has left the dock
        assert.ok(Math.abs(tracker.getCurrent() - 222) < 5);

        append(FILE, manualWash + selfCleaning);
        await tracker.update();
        await tracker.handleJobStatistics({time: 5, area: 4});
        assert.ok(Math.abs(tracker.getCurrent() - (222 + 344 + 377)) < 5);

        append(FILE, nextPreWash);
        await tracker.update();
        await tracker.handleJobStatistics({time: 1, area: 0});
        assert.ok(Math.abs(tracker.getCurrent() - 227) < 5);

        // A job without a wash before it
        tracker.lastWashWithRobotFill.timestamp -= 60 * 60 * 1000;
        append(FILE, manualWash);
        await tracker.handleJobStatistics({time: 0, area: 0});
        assert.strictEqual(tracker.getCurrent(), 0);
    });

    it("keeps the water of the current job when restarting", async () => {
        const secondWash = LINES.findIndex(line => {
            return line.startsWith("I1230 13:05");
        });

        write(FILE, LINES.slice(0, secondWash).join("\n") + "\n");
        let tracker = createTracker();
        await tracker.handleJobStatistics({time: 30, area: 40});
        await tracker.handleJobStatistics({time: 31});
        await tracker.handleJobStatistics({});

        await tracker.handleJobStatistics({time: 0, area: 0});

        append(FILE, LINES.slice(secondWash).join("\n"));
        await tracker.update();
        await tracker.handleJobStatistics({time: 20, area: 25});

        tracker = createTracker();
        assert.ok(Math.abs(tracker.getCurrent() - (RAW_TOTAL * 0.88 + ROBOT_FILLS * 33)) < 1);
        assertRaw(tracker, RAW_TOTAL);
    });
});
