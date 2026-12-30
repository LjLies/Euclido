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
            {timeOfDay: 46071.494099, rate: 255, previousRate: 247}
        );
        assert.deepStrictEqual(
            MideaWaterUsageTracker.PARSE_LINE("I1018 21:31:53.056891   617] [Data] water_pump_flow:0 "),
            {timeOfDay: 77513.056891, rate: 0, previousRate: undefined}
        );
        assert.strictEqual(MideaWaterUsageTracker.PARSE_LINE("garbage water_pump_flow:12"), undefined);
    });

    it("sums up a real log", async () => {
        write(FILE, LOG);

        const tracker = createTracker();
        await tracker.update();

        assertRaw(tracker, RAW_TOTAL);
        assert.strictEqual(tracker.getTotal(), Math.round(RAW_TOTAL * 0.88));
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

    it("counts per job, including the wash that follows right after the start", async () => {
        const secondWash = LINES.findIndex(line => {
            return line.startsWith("I1230 13:05");
        });

        write(FILE, LINES.slice(0, secondWash).join("\n") + "\n");
        let tracker = createTracker();
        await tracker.handleJobStatistics({time: 30, area: 40});
        await tracker.handleJobStatistics({time: 31});
        await tracker.handleJobStatistics({});

        // The first wash hasn't been read yet, but still belongs to the previous job
        await tracker.handleJobStatistics({time: 0, area: 0});
        assert.ok(tracker.getTotal() > 0);
        assert.strictEqual(tracker.getCurrent(), 0);

        append(FILE, LINES.slice(secondWash).join("\n"));
        await tracker.update();
        await tracker.handleJobStatistics({time: 20, area: 25});

        tracker = createTracker();
        assert.strictEqual(tracker.getCurrent(), Math.round((RAW_TOTAL - 200.9) * 0.88));
        assertRaw(tracker, RAW_TOTAL);
    });
});
