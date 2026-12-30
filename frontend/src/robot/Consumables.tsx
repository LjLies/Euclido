import React from "react";
import PaperContainer from "../components/PaperContainer";
import {ListMenu} from "../components/list_menu/ListMenu";
import {
    Capability,
    ConsumableMeta,
    ConsumableState,
    useConsumablePropertiesQuery,
    useConsumableResetMutation,
    useConsumableStateQuery
} from "../api";
import {LinearProgress, Skeleton, Typography} from "@mui/material";
import {ButtonListMenuItem} from "../components/list_menu/ButtonListMenuItem";
import {convertSecondsToHumans, getConsumableName} from "../utils";
import {useCapabilitiesSupported} from "../CapabilitiesProvider";
import {ConsumablesHelp} from "./res/ConsumablesHelp";

const getRemainingLabel = (remaining: ConsumableState["remaining"]): string => {
    switch (remaining.unit) {
        case "minutes":
            return convertSecondsToHumans(60 * remaining.value, false);
        case "liters":
            return `${remaining.value.toFixed(1)} L`;
        case "percent":
            return `${remaining.value} %`;
    }
};

const ConsumableButtonListMenuItem: React.FunctionComponent<{
    consumable: ConsumableMeta,
    state?: ConsumableState
}> = ({
    consumable,
    state
}): React.ReactElement => {
    const {
        mutate: resetConsumable,
        isPending: resetConsumableIsExecuting
    } = useConsumableResetMutation();

    let secondaryLabel = "";
    let buttonColor : "warning" | "error" | undefined;
    let secondaryLabelElement : React.ReactElement | undefined;

    if (state) {
        secondaryLabel = `Remaining: ${getRemainingLabel(state.remaining)}`;

        if (state.remaining.value <= 0) {
            buttonColor = "warning";
            secondaryLabel = "Depleted";
        }


        let percentRemaining;

        if (consumable.unit === "percent") {
            percentRemaining = state.remaining.value / 100;
        } else if (consumable.maxValue !== undefined) {
            percentRemaining = state.remaining.value / consumable.maxValue;
        }

        if (percentRemaining !== undefined) {
            percentRemaining = percentRemaining * 100;
            percentRemaining = Math.round(percentRemaining);
            percentRemaining = Math.max(percentRemaining, 0);
            percentRemaining = Math.min(percentRemaining, 100);

            secondaryLabelElement = (
                <>
                    <LinearProgress
                        variant="determinate"
                        value={percentRemaining}
                        style={{marginTop: "0.5rem", marginBottom: "0.5rem"}}
                    />
                    <span>{secondaryLabel}</span>
                </>
            );
        }
    }



    return (
        <ButtonListMenuItem
            primaryLabel={getConsumableName(consumable.type, consumable.subType)}
            secondaryLabel={secondaryLabelElement ?? secondaryLabel}
            buttonLabel="Reset"
            buttonColor={buttonColor}
            confirmationDialog={{
                title: "Reset consumable?",
                body: `Do you really want to reset the ${getConsumableName(consumable.type, consumable.subType)} consumable?`
            }}
            action={() => {
                resetConsumable(consumable);
            }}
            actionLoading={resetConsumableIsExecuting}
        />
    );
};

const Consumables = (): React.ReactElement => {
    const [waterFilterSupported] = useCapabilitiesSupported(Capability.WaterFilterControl);

    const {
        data: consumableProperties,
        isPending: consumablePropertiesPending,
    } = useConsumablePropertiesQuery();

    const {
        data: consumablesData,
        isPending: consumablesDataPending
    } = useConsumableStateQuery();



    const listItems = React.useMemo(() => {
        if (consumableProperties && consumablesData) {
            return consumableProperties.availableConsumables.map((consumable) => {
                return (
                    <ConsumableButtonListMenuItem
                        consumable={consumable}
                        state={consumablesData.find((e) => e.type === consumable.type && e.subType === consumable.subType)}
                        key={`${consumable.type}_${consumable.subType}`
                        }/>
                );
            });
        } else {
            return [];
        }
    }, [consumableProperties, consumablesData]);

    return (
        <PaperContainer>
            <ListMenu
                primaryHeader={"Consumables"}
                secondaryHeader={"Monitor and reset consumable states"}
                listItems={listItems}
                helpText={ConsumablesHelp}
            />
            {
                consumableProperties?.availableConsumables.length === 0 &&
                <Typography color="textSecondary" sx={{padding: "1rem"}}>
                    {
                        waterFilterSupported ?
                            "The robot itself doesn't report any consumables. If you filter the water for the dock, you can set how long the filter lasts in the Euclido options." :
                            "The robot doesn't report any consumables."
                    }
                </Typography>
            }
            {
                (consumablePropertiesPending || consumablesDataPending) &&
                <div style={{display: "flex", justifyContent: "center"}}>
                    <Skeleton height={"24rem"} width={"100%"}/>
                </div>

            }
        </PaperContainer>
    );
};

export default Consumables;
