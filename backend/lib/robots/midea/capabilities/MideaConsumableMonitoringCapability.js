const ConsumableMonitoringCapability = require("../../../core/capabilities/ConsumableMonitoringCapability");
const ValetudoConsumable = require("../../../entities/core/ValetudoConsumable");

const WATER_FILTER = Object.freeze({
    type: ValetudoConsumable.TYPE.FILTER,
    subType: ValetudoConsumable.SUB_TYPE.WATER
});

/**
 * The robot doesn't report any consumables. The only one is the water filter the user can tell Euclido about
 *
 * @extends ConsumableMonitoringCapability<import("../MideaJ15ProUltraValetudoRobot")>
 */
class MideaConsumableMonitoringCapability extends ConsumableMonitoringCapability {
    /**
     * @param {object} options
     * @param {import("../MideaJ15ProUltraValetudoRobot")} options.robot
     */
    constructor(options) {
        super(options);

        // Otherwise, it would only be noticed with MQTT or while someone is looking at the consumables
        this.robot.waterUsageTracker.onWaterUsed(() => {
            this.updateEvents(this.getCurrentConsumables());
        });
    }

    async getConsumables() {
        const consumables = this.getCurrentConsumables();

        this.updateEvents(consumables);

        return consumables;
    }

    /**
     * @private
     * @param {Array<ValetudoConsumable>} consumables
     */
    updateEvents(consumables) {
        const pendingEvent = this.robot.valetudoEventStore.getById(`consumable_depleted_${WATER_FILTER.type}_${WATER_FILTER.subType}`);

        if (!consumables.some(consumable => consumable.remaining.value === 0)) {
            // It might've been turned off or given a higher capacity
            this.markEventsAsProcessed(WATER_FILTER.type, WATER_FILTER.subType);
        } else if (!pendingEvent || pendingEvent.processed) {
            this.raiseEventIfRequired(consumables);
        }
    }

    /**
     * @private
     * @returns {Array<ValetudoConsumable>}
     */
    getCurrentConsumables() {
        if (this.robot.waterFilter.getCapacity() === 0) {
            return [];
        }

        return [
            new ValetudoConsumable({
                ...WATER_FILTER,
                remaining: {
                    value: this.robot.waterFilter.getRemaining(),
                    unit: ValetudoConsumable.UNITS.LITERS
                }
            })
        ];
    }

    /**
     * @param {string} type
     * @param {string} [subType]
     * @returns {Promise<void>}
     */
    async resetConsumable(type, subType) {
        if (type !== WATER_FILTER.type || subType !== WATER_FILTER.subType || this.robot.waterFilter.getCapacity() === 0) {
            throw new Error("No such consumable");
        }

        this.robot.waterFilter.replace();
        this.markEventsAsProcessed(type, subType);
    }

    getProperties() {
        const capacity = this.robot.waterFilter.getCapacity();

        return {
            availableConsumables: capacity === 0 ? [] : [
                {
                    ...WATER_FILTER,
                    unit: ValetudoConsumable.UNITS.LITERS,
                    maxValue: capacity
                }
            ]
        };
    }
}

module.exports = MideaConsumableMonitoringCapability;
