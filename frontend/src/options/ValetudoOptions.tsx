import React from "react";
import {
    RestartAlt as ConfigRestoreIcon,
    SystemUpdateAlt as UpdaterIcon,
    Badge as FriendlyNameIcon,
    Highlight as EmergencyLightIcon,
    Chair as FurnitureOnMapIcon,
    WaterDrop as WaterFilterIcon,
} from "@mui/icons-material";
import {ListMenu} from "../components/list_menu/ListMenu";
import PaperContainer from "../components/PaperContainer";
import {
    UpdaterConfiguration,
    Capability,
    useEmergencyLightMutation,
    useEmergencyLightStateQuery,
    useFurnitureOnMapMutation,
    useFurnitureOnMapQuery,
    useRestoreDefaultConfigurationMutation,
    useUpdaterConfigurationMutation,
    useUpdaterConfigurationQuery,
    useValetudoCustomizationsMutation,
    useValetudoCustomizationsQuery,
    useWaterFilterMutation,
    useWaterFilterStateQuery
} from "../api";
import {useCapabilitiesSupported} from "../CapabilitiesProvider";
import {ButtonListMenuItem} from "../components/list_menu/ButtonListMenuItem";
import {SelectListMenuItem, SelectListMenuItemOption} from "../components/list_menu/SelectListMenuItem";
import {ToggleSwitchListMenuItem} from "../components/list_menu/ToggleSwitchListMenuItem";
import {SpacerListMenuItem} from "../components/list_menu/SpacerListMenuItem";
import { TextEditModalListMenuItem } from "../components/list_menu/TextEditModalListMenuItem";
import { DuststreamingListMenuItem } from "../components/list_menu/DuststreamingListMenuItem";


const ConfigRestoreButtonListMenuItem = (): React.ReactElement => {
    const {
        mutate: restoreDefaultConfiguration,
        isPending: restoreDefaultConfigurationIsExecuting
    } = useRestoreDefaultConfigurationMutation();

    return (
        <ButtonListMenuItem
            primaryLabel="Restore Default Configuration"
            secondaryLabel="This will only affect Euclido"
            icon={<ConfigRestoreIcon/>}
            buttonLabel="Go"
            buttonColor={"error"}
            confirmationDialog={{
                title: "Restore default Euclido configuration?",
                body: "Are you sure that you want to restore the default configuration? This will not affect Wi-Fi settings, Map data etc."
            }}
            action={() => {
                restoreDefaultConfiguration();
            }}
            actionLoading={restoreDefaultConfigurationIsExecuting}
        />
    );
};

const FriendlyNameEditModalListMenuItem = (): React.ReactElement => {
    const {
        data: valetudoCustomizations,
        isPending: valetudoCustomizationsPending,
    } = useValetudoCustomizationsQuery();
    const {
        mutate: updateValetudoCustomizations,
        isPending: valetudoCustomizationsUpdating
    } = useValetudoCustomizationsMutation();

    const description = "Set a custom friendly name for Network Advertisement, MQTT etc.";
    let secondaryLabel = description;

    if (valetudoCustomizations && valetudoCustomizations.friendlyName !== "") {
        secondaryLabel = valetudoCustomizations.friendlyName;
    }

    return (
        <TextEditModalListMenuItem
            isLoading={valetudoCustomizationsPending || valetudoCustomizationsUpdating}
            value={valetudoCustomizations?.friendlyName ?? ""}

            dialog={{
                title: "Custom Friendly Name",
                description: description,

                validatingTransformer: (newValue: string) => {
                    return newValue.replace(/[^a-zA-Z0-9 -]/g, "").slice(0,24);
                },
                onSave: (newValue: string) => {
                    updateValetudoCustomizations({
                        friendlyName: newValue
                    });
                }
            }}

            icon={<FriendlyNameIcon/>}
            primaryLabel={"Custom Friendly Name"}
            secondaryLabel={secondaryLabel}
        />
    );
};

const updateProviders : Array<SelectListMenuItemOption> = [
    {
        value: "github",
        label: "Release"
    },
    {
        value: "github_nightly",
        label: "Nightly"
    }
];

const UpdateProviderSelectListMenuItem = (): React.ReactElement => {
    const {
        data: storedConfiguration,
        isPending: configurationPending,
        isError: configurationError,
    } = useUpdaterConfigurationQuery();

    const {mutate: updateConfiguration, isPending: configurationUpdating} = useUpdaterConfigurationMutation();

    const disabled = configurationPending || configurationUpdating || configurationError;

    const currentValue = updateProviders.find(provider => provider.value === storedConfiguration?.updateProvider) ?? {value: "", label: ""};

    return (
        <SelectListMenuItem
            options={updateProviders}
            currentValue={currentValue}
            setValue={(e) => {
                updateConfiguration({
                    updateProvider: e.value
                } as UpdaterConfiguration);
            }}
            disabled={disabled}
            loadingOptions={false}
            loadError={configurationError}
            primaryLabel="Update Channel"
            secondaryLabel="Select the channel used by the inbuilt updater"
            icon={<UpdaterIcon/>}
        />
    );
};

const emergencyLightLevels: Array<SelectListMenuItemOption> = [0, 25, 50, 75, 100].map(level => {
    return {
        value: `${level}`,
        label: level === 0 ? "Off" : `${level}%`
    };
});

const EmergencyLightSelectListMenuItem = (): React.ReactElement => {
    const {data, isPending, isError} = useEmergencyLightStateQuery();
    const {mutate: setLevel, isPending: updating} = useEmergencyLightMutation();

    const currentValue = emergencyLightLevels.find(option => {
        return option.value === `${data?.level}`;
    }) ?? {value: `${data?.level ?? ""}`, label: data ? `${data.level}%` : ""};

    return (
        <SelectListMenuItem
            options={emergencyLightLevels}
            currentValue={currentValue}
            setValue={(e) => {
                setLevel(parseInt(e.value));
            }}
            disabled={isPending || updating || isError}
            loadingOptions={false}
            loadError={isError}
            primaryLabel="Emergency Light"
            secondaryLabel="Turn on the robot's light when its dock loses power"
            icon={<EmergencyLightIcon/>}
        />
    );
};

const FurnitureOnMapSwitchListMenuItem = (): React.ReactElement => {
    const {data, isFetching, isError} = useFurnitureOnMapQuery();
    const {mutate: setEnabled, isPending: updating} = useFurnitureOnMapMutation();

    return (
        <ToggleSwitchListMenuItem
            value={data?.enabled ?? false}
            setValue={(value) => {
                setEnabled(value);
            }}
            disabled={isFetching || updating || isError}
            loadError={isError}
            primaryLabel="Furniture and Doors on the Map"
            secondaryLabel="Show recognized doors, beds and other furniture like obstacles"
            icon={<FurnitureOnMapIcon/>}
        />
    );
};

const WaterFilterEditModalListMenuItem = (): React.ReactElement => {
    const {data, isPending} = useWaterFilterStateQuery();
    const {mutate: setCapacity, isPending: updating} = useWaterFilterMutation();

    const capacity = data?.capacity ?? 0;

    return (
        <TextEditModalListMenuItem
            isLoading={isPending || updating}
            value={capacity === 0 ? "" : `${capacity}`}

            dialog={{
                title: "Water Filter",
                description: "If you filter the water for the dock, enter how many liters the filter lasts. What's left of it is then shown with the consumables, where you can reset it after replacing the filter.\n\nLeave this empty to turn it off.",

                validatingTransformer: (newValue: string) => {
                    return newValue.replace(/\D/g, "").slice(0, 4);
                },
                onSave: (newValue: string) => {
                    setCapacity(newValue === "" ? 0 : parseInt(newValue));
                }
            }}

            icon={<WaterFilterIcon/>}
            primaryLabel="Water Filter"
            secondaryLabel={capacity === 0 ? "Monitor a filter for the dock's water as a consumable" : `Lasts ${capacity} L`}
        />
    );
};

const ValetudoOptions = (): React.ReactElement => {
    const [
        duststreamingCapabilitySupported,
        emergencyLightCapabilitySupported,
        furnitureOnMapCapabilitySupported,
        waterFilterCapabilitySupported
    ] = useCapabilitiesSupported(
        Capability.Duststreaming,
        Capability.EmergencyLightControl,
        Capability.FurnitureOnMapControl,
        Capability.WaterFilterControl,
    );

    const listItems = React.useMemo(() => {
        const items = [
            <ConfigRestoreButtonListMenuItem key={"configRestoreAction"}/>,
            <SpacerListMenuItem key={"spacer0"}/>,
            <FriendlyNameEditModalListMenuItem key={"friendlyName"}/>,
            <UpdateProviderSelectListMenuItem key={"updateProviderSelect"}/>,
        ];

        if (emergencyLightCapabilitySupported) {
            items.push(<EmergencyLightSelectListMenuItem key={"emergencyLight"}/>);
        }

        if (furnitureOnMapCapabilitySupported) {
            items.push(<FurnitureOnMapSwitchListMenuItem key={"furnitureOnMap"}/>);
        }

        if (waterFilterCapabilitySupported) {
            items.push(<WaterFilterEditModalListMenuItem key={"waterFilter"}/>);
        }

        if (duststreamingCapabilitySupported) {
            items.push(
                <SpacerListMenuItem key={"spacer1"}/>,
                <DuststreamingListMenuItem key={"duststreaming"}/>
            );
        }

        return items;
    }, [duststreamingCapabilitySupported, emergencyLightCapabilitySupported, furnitureOnMapCapabilitySupported, waterFilterCapabilitySupported]);

    return (
        <PaperContainer>
            <ListMenu
                primaryHeader={"Euclido Options"}
                secondaryHeader={"Tunables and actions provided by Euclido"}
                listItems={listItems}
            />
        </PaperContainer>
    );
};

export default ValetudoOptions;
