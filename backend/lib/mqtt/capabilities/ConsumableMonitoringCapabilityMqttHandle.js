const CapabilityMqttHandle = require("./CapabilityMqttHandle");

const Commands = require("../common/Commands");
const ComponentType = require("../homeassistant/ComponentType");
const DataType = require("../homie/DataType");
const DeviceClass = require("../homeassistant/DeviceClass");
const EntityCategory = require("../homeassistant/EntityCategory");
const HassAnchor = require("../homeassistant/HassAnchor");
const InLineHassComponent = require("../homeassistant/components/InLineHassComponent");
const Logger = require("../../Logger");
const PropertyMqttHandle = require("../handles/PropertyMqttHandle");
const StateClass = require("../homeassistant/StateClass");
const Unit = require("../common/Unit");
const ValetudoConsumable = require("../../entities/core/ValetudoConsumable");

class ConsumableMonitoringCapabilityMqttHandle extends CapabilityMqttHandle {
    /**
     * @param {object} options
     * @param {import("../handles/RobotMqttHandle")} options.parent
     * @param {import("../MqttController")} options.controller MqttController instance
     * @param {import("../../core/ValetudoRobot")} options.robot
     * @param {import("../../core/capabilities/ConsumableMonitoringCapability")} options.capability
     */
    constructor(options) {
        super(Object.assign(options, {
            friendlyName: "Consumables monitoring",
            helpMayChange: {
                "Properties": "Consumables depend on the robot model.",
                "Property datatype and units": "Some robots send consumables as remaining time, others send them as " +
                    "endurance percent remaining. Water filters are sent as liters remaining.",
            }
        }));
        this.capability = options.capability;
        /* @type {Array<import("../../entities/core/ValetudoConsumable")>} */
        this.consumables = [];
        /** @type {Map<string, Array<PropertyMqttHandle>>} */
        this.consumableHandles = new Map();

        this.getAvailableConsumables().forEach((consumable, topicId) => {
            this.addNewConsumable(topicId, consumable.type, consumable.subType, consumable.unit);
        });
    }

    /**
     * @private
     * @return {Map<string, import("../../core/capabilities/ConsumableMonitoringCapability").ConsumableMeta>}
     */
    getAvailableConsumables() {
        return new Map(this.capability.getProperties().availableConsumables.map(consumable => {
            return [this.genConsumableTopicId(consumable.type, consumable.subType), consumable];
        }));
    }

    /**
     * Some consumables are only there if the user has enabled them
     *
     * @private
     * @return {boolean}
     */
    haveAvailableConsumablesChanged() {
        const available = this.getAvailableConsumables();

        return available.size !== this.consumableHandles.size || [...available.keys()].some(topicId => {
            return !this.consumableHandles.has(topicId);
        });
    }

    /**
     * @private
     * @return {Promise<void>}
     */
    async updateAvailableConsumables() {
        await this.controller.reconfigure(async () => {
            // Might've been handled while waiting for another reconfiguration
            if (!this.haveAvailableConsumablesChanged()) {
                return;
            }

            const available = this.getAvailableConsumables();

            await this.deconfigure({unsubscribe: false});

            for (const [topicId, handles] of this.consumableHandles) {
                if (!available.has(topicId)) {
                    for (const handle of handles) {
                        for (const component of handle.hassComponents) {
                            await component.removeAutoconf();
                        }

                        this.deregisterChild(handle);
                    }

                    this.consumableHandles.delete(topicId);
                }
            }

            available.forEach((consumable, topicId) => {
                if (!this.consumableHandles.has(topicId)) {
                    this.addNewConsumable(topicId, consumable.type, consumable.subType, consumable.unit);
                }
            });

            await this.configure();
        });
    }

    /**
     * @private
     * @param {import("../../entities/core/ValetudoConsumable").TYPE} type
     * @param {import("../../entities/core/ValetudoConsumable").SUB_TYPE} subType
     * @return {string}
     */
    genConsumableTopicId(type, subType) {
        let name = type;
        if (subType !== ValetudoConsumable.SUB_TYPE.NONE) {
            name += "-" + subType;
        }
        return name;
    }

    /**
     * @private
     * @param {import("../../entities/core/ValetudoConsumable").TYPE} type
     * @param {import("../../entities/core/ValetudoConsumable").SUB_TYPE} subType
     * @return {string}
     */
    genConsumableFriendlyName(type, subType) {
        let name = "";
        if (subType !== ValetudoConsumable.SUB_TYPE.NONE && subType !== ValetudoConsumable.SUB_TYPE.ALL) {
            name += SUBTYPE_MAPPING[subType] + " ";
        }
        name += TYPE_MAPPING[type];
        return name;
    }

    /**
     * @private
     * @param {string} topicId
     * @param {import("../../entities/core/ValetudoConsumable").TYPE} type
     * @param {import("../../entities/core/ValetudoConsumable").SUB_TYPE} subType
     * @param {import("../../entities/core/ValetudoConsumable").UNITS} unit
     * @return {void}
     */
    addNewConsumable(topicId, type, subType, unit) {
        const unitProperties = UNIT_MAPPING[unit];
        const handles = [
            new PropertyMqttHandle({
                parent: this,
                controller: this.controller,
                topicName: topicId,
                friendlyName: this.genConsumableFriendlyName(type, subType),
                datatype: unitProperties.datatype,
                unit: unitProperties.homieUnit,
                format: unitProperties.format,
                getter: async () => {
                    const consumable = this.consumables.find(c => c.type === type && c.subType === subType);

                    if (consumable) {
                        // Raw value for Home Assistant
                        await this.controller.hassAnchorProvider.getAnchor(
                            HassAnchor.ANCHOR.CONSUMABLE_VALUE + topicId
                        ).post(consumable.remaining.value);

                        return consumable.remaining.value * unitProperties.homieFactor;
                    }

                    return null;
                },
                helpText: unitProperties.helpText
            }).also((prop) => {
                this.controller.withHass((hass) => {
                    prop.attachHomeAssistantComponent(
                        new InLineHassComponent({
                            hass: hass,
                            robot: this.robot,
                            name: `${this.capability.getType()}_${topicId.replace("-", "_")}`,
                            friendlyName: this.genConsumableFriendlyName(type, subType),
                            componentType: ComponentType.SENSOR,
                            baseTopicReference: this.controller.hassAnchorProvider.getTopicReference(
                                HassAnchor.REFERENCE.HASS_CONSUMABLE_STATE + topicId
                            ),
                            autoconf: {
                                state_topic: this.controller.hassAnchorProvider.getTopicReference(
                                    HassAnchor.REFERENCE.HASS_CONSUMABLE_STATE + topicId
                                ),
                                unit_of_measurement: unitProperties.hassUnit,
                                icon: "mdi:progress-wrench",
                                entity_category: EntityCategory.DIAGNOSTIC,
                                state_class: StateClass.MEASUREMENT,
                                device_class: unitProperties.deviceClass
                            },
                            topics: {
                                "": this.controller.hassAnchorProvider.getAnchor(
                                    HassAnchor.ANCHOR.CONSUMABLE_VALUE + topicId
                                )
                            }
                        })
                    );
                });
            }),
            new PropertyMqttHandle({
                parent: this,
                controller: this.controller,
                topicName: `${topicId}/reset`,
                friendlyName: "Reset the consumable",
                datatype: DataType.ENUM,
                format: Commands.BASIC.PERFORM,
                setter: async (value) => {
                    await this.capability.resetConsumable(type, subType);
                    await this.updateInternalState(); // FIXME: this should also republish the state of the other child
                }
            }).also((prop) => {
                this.controller.withHass((hass) => {
                    prop.attachHomeAssistantComponent(
                        new InLineHassComponent({
                            hass: hass,
                            robot: this.robot,
                            name: `${this.capability.getType()}_${topicId.replace("-", "_")}_reset`,
                            friendlyName: `Reset ${this.genConsumableFriendlyName(type, subType)} Consumable`,
                            componentType: ComponentType.BUTTON,
                            autoconf: {
                                command_topic: `${prop.getBaseTopic()}/set`,
                                payload_press: Commands.BASIC.PERFORM,
                                icon: "mdi:restore",
                                entity_category: EntityCategory.DIAGNOSTIC
                            }
                        })
                    );
                });
            })
        ];

        handles.forEach(handle => {
            this.registerChild(handle);
        });
        this.consumableHandles.set(topicId, handles);
    }

    async refresh() {
        if (this.controller.isInitialized && this.haveAvailableConsumablesChanged()) {
            try {
                await this.updateAvailableConsumables();
            } catch (e) {
                Logger.warn("Error while updating the available consumables", e);
            }
        }

        await this.updateInternalState();
        await super.refresh();
    }

    async updateInternalState() {
        let newConsumables;
        try {
            newConsumables = await this.capability.getConsumables();

            this.consumables = newConsumables;
        } catch (e) {
            /* intentional */
        }
    }
}

const TYPE_MAPPING = Object.freeze({
    [ValetudoConsumable.TYPE.BRUSH]: "Brush",
    [ValetudoConsumable.TYPE.FILTER]: "Filter",
    [ValetudoConsumable.TYPE.CLEANING]: "Cleaning",
    [ValetudoConsumable.TYPE.MOP]: "Mop",
    [ValetudoConsumable.TYPE.DETERGENT]: "Detergent",
    [ValetudoConsumable.TYPE.BIN]: "Bin",
});

const SUBTYPE_MAPPING = Object.freeze({
    [ValetudoConsumable.SUB_TYPE.MAIN]: "Main",
    [ValetudoConsumable.SUB_TYPE.SECONDARY]: "Secondary",
    [ValetudoConsumable.SUB_TYPE.SIDE_RIGHT]: "Right",
    [ValetudoConsumable.SUB_TYPE.SIDE_LEFT]: "Left",
    [ValetudoConsumable.SUB_TYPE.ALL]: "",
    [ValetudoConsumable.SUB_TYPE.NONE]: "",
    [ValetudoConsumable.SUB_TYPE.DOCK]: "Dock",
    [ValetudoConsumable.SUB_TYPE.SENSOR]: "Sensor",
    [ValetudoConsumable.SUB_TYPE.WHEEL]: "Wheel",
    [ValetudoConsumable.SUB_TYPE.WATER]: "Water",
});

const UNIT_MAPPING = Object.freeze({
    [ValetudoConsumable.UNITS.MINUTES]: {
        datatype: DataType.INTEGER,
        homieUnit: undefined,
        homieFactor: 60, // Homie gets seconds
        format: undefined,
        hassUnit: Unit.MINUTES,
        deviceClass: DeviceClass.DURATION,
        helpText: "This handle returns the consumable remaining endurance time as an int representing seconds remaining."
    },
    [ValetudoConsumable.UNITS.PERCENT]: {
        datatype: DataType.INTEGER,
        homieUnit: Unit.PERCENT,
        homieFactor: 1,
        format: "0:100",
        hassUnit: Unit.PERCENT,
        deviceClass: undefined,
        helpText: "This handle returns the consumable remaining endurance percentage."
    },
    [ValetudoConsumable.UNITS.LITERS]: {
        datatype: DataType.FLOAT,
        homieUnit: Unit.LITER,
        homieFactor: 1,
        format: undefined,
        hassUnit: Unit.LITER,
        deviceClass: DeviceClass.VOLUME_STORAGE,
        helpText: "This handle returns how many liters the consumable is still good for."
    },
});

ConsumableMonitoringCapabilityMqttHandle.OPTIONAL = true;

module.exports = ConsumableMonitoringCapabilityMqttHandle;
