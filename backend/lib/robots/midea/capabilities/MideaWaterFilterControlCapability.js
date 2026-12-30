const ConsumableMonitoringCapability = require("../../../core/capabilities/ConsumableMonitoringCapability");
const WaterFilterControlCapability = require("../../../core/capabilities/WaterFilterControlCapability");

/**
 * @extends WaterFilterControlCapability<import("../MideaJ15ProUltraValetudoRobot")>
 */
class MideaWaterFilterControlCapability extends WaterFilterControlCapability {
    async getCapacity() {
        return this.robot.waterFilter.getCapacity();
    }

    /**
     * @param {number} capacity
     */
    async setCapacity(capacity) {
        this.robot.waterFilter.setCapacity(capacity);

        // The new capacity might already be used up, or no longer be
        await this.robot.capabilities[ConsumableMonitoringCapability.TYPE].getConsumables();
    }
}

module.exports = MideaWaterFilterControlCapability;
