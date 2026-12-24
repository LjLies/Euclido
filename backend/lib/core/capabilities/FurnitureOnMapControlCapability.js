const SimpleToggleCapability = require("./SimpleToggleCapability");

/**
 * Whether the furniture and doors the robot recognizes are drawn on the map like obstacles
 *
 * @template {import("../ValetudoRobot")} T
 * @extends SimpleToggleCapability<T>
 */
class FurnitureOnMapControlCapability extends SimpleToggleCapability {
    getType() {
        return FurnitureOnMapControlCapability.TYPE;
    }
}

FurnitureOnMapControlCapability.TYPE = "FurnitureOnMapControlCapability";

module.exports = FurnitureOnMapControlCapability;
