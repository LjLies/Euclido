const FurnitureOnMapControlCapability = require("../../../core/capabilities/FurnitureOnMapControlCapability");

/**
 * This only changes what is drawn on the map. The robot isn't told about it
 *
 * @extends FurnitureOnMapControlCapability<import("../MideaValetudoRobot")>
 */
class MideaFurnitureOnMapControlCapability extends FurnitureOnMapControlCapability {
    /**
     * @returns {Promise<boolean>}
     */
    async isEnabled() {
        return this.robot.mapParser.showSceneObjects;
    }

    /**
     * @returns {Promise<void>}
     */
    async enable() {
        this.robot.setSceneObjectsOnMap(true);
    }

    /**
     * @returns {Promise<void>}
     */
    async disable() {
        this.robot.setSceneObjectsOnMap(false);
    }
}

module.exports = MideaFurnitureOnMapControlCapability;
