const CurrentStatisticsCapability = require("../../../core/capabilities/CurrentStatisticsCapability");
const ValetudoDataPoint = require("../../../entities/core/ValetudoDataPoint");

/**
 * @extends CurrentStatisticsCapability<import("../MideaValetudoRobot")>
 */
class MideaCurrentStatisticsCapability extends CurrentStatisticsCapability {
    /**
     * @param {object} options
     * @param {import("../MideaValetudoRobot")} options.robot
     */
    constructor(options) {
        super(options);

        this.currentStatistics = {
            time: undefined,
            area: undefined
        };
    }

    /**
     * @return {Promise<Array<ValetudoDataPoint>>}
     */
    async getStatistics() {
        await this.robot.pollState(); //fetching robot state populates the capability's internal state. somewhat spaghetti :(

        const statistics = [
            new ValetudoDataPoint({
                type: ValetudoDataPoint.TYPES.TIME,
                value: this.currentStatistics.time
            }),
            new ValetudoDataPoint({
                type: ValetudoDataPoint.TYPES.AREA,
                value: this.currentStatistics.area
            })
        ];

        if (this.robot.waterUsageTracker) {
            statistics.push(new ValetudoDataPoint({
                type: ValetudoDataPoint.TYPES.WATER,
                value: this.robot.waterUsageTracker.getCurrent()
            }));
        }

        return statistics;
    }

    getProperties() {
        return {
            availableStatistics: [
                ValetudoDataPoint.TYPES.TIME,
                ValetudoDataPoint.TYPES.AREA,
                ...(this.robot.waterUsageTracker ? [ValetudoDataPoint.TYPES.WATER] : [])
            ]
        };
    }
}

module.exports = MideaCurrentStatisticsCapability;
