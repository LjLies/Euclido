const Capability = require("./Capability");
const NotImplementedError = require("../NotImplementedError");

/**
 * A filter for the dock's clean water, such as a cartridge in the jug that is used to refill the tank.
 * The robot doesn't know about it. With a capacity set, it's part of the ConsumableMonitoringCapability
 *
 * @template {import("../ValetudoRobot")} T
 * @extends Capability<T>
 */
class WaterFilterControlCapability extends Capability {
    /**
     * @abstract
     * @returns {Promise<number>} in liters, 0 = no filter
     */
    async getCapacity() {
        throw new NotImplementedError();
    }

    /**
     * @abstract
     * @param {number} capacity in liters, 0 = no filter
     * @returns {Promise<void>}
     */
    async setCapacity(capacity) {
        throw new NotImplementedError();
    }

    getType() {
        return WaterFilterControlCapability.TYPE;
    }
}

WaterFilterControlCapability.TYPE = "WaterFilterControlCapability";

module.exports = WaterFilterControlCapability;
