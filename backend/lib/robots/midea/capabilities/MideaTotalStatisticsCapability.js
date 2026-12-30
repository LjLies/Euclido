const TotalStatisticsCapability = require("../../../core/capabilities/TotalStatisticsCapability");
const ValetudoDataPoint = require("../../../entities/core/ValetudoDataPoint");

/**
 * The robot doesn't seem to report any totals, so this only has what is counted here
 *
 * @extends TotalStatisticsCapability<import("../MideaValetudoRobot")>
 */
class MideaTotalStatisticsCapability extends TotalStatisticsCapability {
    /**
     * @return {Promise<Array<ValetudoDataPoint>>}
     */
    async getStatistics() {
        return [
            new ValetudoDataPoint({
                type: ValetudoDataPoint.TYPES.WATER,
                value: this.robot.waterUsageTracker.getTotal()
            })
        ];
    }

    getProperties() {
        return {
            availableStatistics: [
                ValetudoDataPoint.TYPES.WATER
            ]
        };
    }
}

module.exports = MideaTotalStatisticsCapability;
