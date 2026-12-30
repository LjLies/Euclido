const assert = require("node:assert");
const {beforeEach, describe, it} = require("node:test");

const MideaConsumableMonitoringCapability = require("../../../../lib/robots/midea/capabilities/MideaConsumableMonitoringCapability");
const MideaWaterFilter = require("../../../../lib/robots/midea/MideaWaterFilter");
const MideaWaterFilterControlCapability = require("../../../../lib/robots/midea/capabilities/MideaWaterFilterControlCapability");
const ValetudoEventStore = require("../../../../lib/ValetudoEventStore");

const EVENT_ID = "consumable_depleted_filter_water";

describe("MideaWaterFilter", () => {
    let robot;
    let consumables;
    let control;
    let total;
    let raisedCount;
    let useWater;

    beforeEach(() => {
        let stored;
        const listeners = [];

        total = 5000;
        raisedCount = 0;
        useWater = (ml) => {
            total += ml;
            listeners.forEach(listener => {
                listener();
            });
        };

        const waterUsageTracker = {
            getTotal: () => {
                return total;
            },
            onWaterUsed: (listener) => {
                listeners.push(listener);
            }
        };

        robot = {
            waterUsageTracker: waterUsageTracker,
            waterFilter: new MideaWaterFilter({
                store: {
                    get: () => {
                        return stored;
                    },
                    set: (value) => {
                        stored = value;
                    }
                },
                waterUsageTracker: waterUsageTracker
            }),
            valetudoEventStore: new ValetudoEventStore({}),
            capabilities: {}
        };
        robot.valetudoEventStore.onEventRaised(() => {
            raisedCount++;
        });

        consumables = new MideaConsumableMonitoringCapability({robot: robot});
        control = new MideaWaterFilterControlCapability({robot: robot});
        robot.capabilities[consumables.getType()] = consumables;
    });

    const getRemaining = async () => {
        return (await consumables.getConsumables())[0].remaining.value;
    };

    it("offers no consumable without a capacity", async () => {
        assert.strictEqual(await control.getCapacity(), 0);
        assert.deepStrictEqual(await consumables.getConsumables(), []);
        assert.deepStrictEqual(consumables.getProperties().availableConsumables, []);
        await assert.rejects(consumables.resetConsumable("filter", "water"));
    });

    it("counts down from when the capacity was set, and again after a reset", async () => {
        await control.setCapacity(100);
        assert.deepStrictEqual(consumables.getProperties().availableConsumables, [
            {type: "filter", subType: "water", unit: "liters", maxValue: 100}
        ]);
        assert.strictEqual(await getRemaining(), 100);

        useWater(2340);
        assert.strictEqual(await getRemaining(), 97.7);

        await consumables.resetConsumable("filter", "water");
        assert.strictEqual(await getRemaining(), 100);
    });

    it("keeps the used amount when the capacity changes", async () => {
        await control.setCapacity(100);
        useWater(10000);

        await control.setCapacity(150);
        assert.strictEqual(await getRemaining(), 140);

        await control.setCapacity(0);
        useWater(5000);
        await control.setCapacity(150);
        assert.strictEqual(await getRemaining(), 135);
    });

    it("raises one event when the filter is depleted, without anyone asking for the consumables", async () => {
        await control.setCapacity(1);
        useWater(900);
        assert.strictEqual(raisedCount, 0);

        useWater(200);
        useWater(200);
        assert.strictEqual(await getRemaining(), 0);
        assert.strictEqual(raisedCount, 1);

        await consumables.resetConsumable("filter", "water");
        assert.strictEqual(robot.valetudoEventStore.getById(EVENT_ID).processed, true);

        useWater(1000);
        assert.strictEqual(raisedCount, 2);
    });

    it("updates the event when the capacity changes", async () => {
        await control.setCapacity(10);
        useWater(5000);

        await control.setCapacity(4);
        assert.strictEqual(robot.valetudoEventStore.getById(EVENT_ID).processed, false);

        await control.setCapacity(0);
        assert.strictEqual(robot.valetudoEventStore.getById(EVENT_ID).processed, true);
    });

    it("rejects invalid capacities", async () => {
        for (const capacity of [-1, 1.5, 10000, NaN]) {
            await assert.rejects(control.setCapacity(capacity));
        }
        assert.strictEqual(await control.getCapacity(), 0);
    });
});
