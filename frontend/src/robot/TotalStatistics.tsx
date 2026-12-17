import React from "react";
import {
    Box,
    Button,
    Card,
    CardContent,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid2,
    Skeleton,
    Typography,
} from "@mui/material";
import {Capability, useTotalStatisticsQuery, ValetudoDataPoint} from "../api";
import {useCapabilitiesSupported} from "../CapabilitiesProvider";
import PaperContainer from "../components/PaperContainer";
import {getFriendlyStatName, getHumanReadableStatValue} from "../utils";
import {statisticsAchievements} from "./res/StatisticsAchievements";
import {useIsMobileView} from "../hooks";
import StatisticsBadge from "./StatisticsBadge";

const StatisticsGridItem = ({dataPoint}: {dataPoint: ValetudoDataPoint}): React.ReactElement => {
    const [overviewDialogOpen, setOverviewDialogOpen] = React.useState(false);
    const dialogTitleId = React.useId();
    const mobileView = useIsMobileView();
    const statName = getFriendlyStatName(dataPoint);
    const achievements = statisticsAchievements[dataPoint.type];
    const latestAchievement = achievements.find(achievement => dataPoint.value >= achievement.value);

    return (
        <Grid2 size={{xs: 12, sm: 4}}>
            <Card variant="outlined" sx={{height: "100%"}}>
                <CardContent sx={{height: "100%", display: "flex", flexDirection: "column", gap: 2}}>
                    <Box>
                        <Typography variant="overline" component="h2" color="text.secondary">
                            Total {statName}
                        </Typography>
                        <Typography variant="h5" component="p" sx={{fontVariantNumeric: "tabular-nums"}}>
                            {getHumanReadableStatValue(dataPoint)}
                        </Typography>
                    </Box>
                    <Box sx={{flexGrow: 1, borderTop: 1, borderColor: "divider", pt: 2}}>
                        <StatisticsBadge type={dataPoint.type} achievement={latestAchievement}/>
                        {latestAchievement && (
                            <Typography variant="body2" color="text.secondary" textAlign="center" sx={{mt: 1}}>
                                {latestAchievement.description}
                            </Typography>
                        )}
                    </Box>
                    <Button variant="outlined" aria-label={`View ${statName.toLowerCase()} achievements`}
                        onClick={() => setOverviewDialogOpen(true)}>
                        View achievements
                    </Button>
                </CardContent>
            </Card>
            <Dialog
                open={overviewDialogOpen}
                onClose={() => setOverviewDialogOpen(false)}
                fullScreen={mobileView}
                fullWidth
                maxWidth="md"
                aria-labelledby={dialogTitleId}
            >
                <DialogTitle id={dialogTitleId}>{statName} Achievements</DialogTitle>
                <DialogContent dividers>
                    <Grid2 container spacing={2}>
                        {[...achievements].reverse().map(achievement => {
                            const achieved = dataPoint.value >= achievement.value;

                            return (
                                <Grid2 size={{xs: 6, sm: 4}} key={achievement.value}>
                                    <Card variant="outlined" sx={{height: "100%"}}>
                                        <CardContent sx={{px: {xs: 1, sm: 2}}}>
                                            <StatisticsBadge type={dataPoint.type}
                                                achievement={achieved ? achievement : undefined}/>
                                            {achieved && (
                                                <>
                                                    <Typography variant="body2" sx={{mt: 1}}>
                                                        {achievement.description}
                                                    </Typography>
                                                    <Typography variant="body2" color="text.secondary" sx={{mt: 1}}>
                                                        Achieved at {getHumanReadableStatValue({
                                                            ...dataPoint,
                                                            value: achievement.value,
                                                        })}
                                                    </Typography>
                                                </>
                                            )}
                                        </CardContent>
                                    </Card>
                                </Grid2>
                            );
                        })}
                    </Grid2>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOverviewDialogOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>
        </Grid2>
    );
};

const TotalStatisticsInternal: React.FunctionComponent = (): React.ReactElement => {
    const {
        data: totalStatisticsState,
        isPending: totalStatisticsPending,
        isError: totalStatisticsError,
    } = useTotalStatisticsQuery();

    return React.useMemo(() => {
        if (totalStatisticsPending) {
            return (
                <Skeleton height={"24rem"}/>
            );
        }

        if (totalStatisticsError || !totalStatisticsState) {
            return <Typography color="error">Error loading statistics</Typography>;
        }

        const statistics = [...totalStatisticsState].sort((a, b) => {
            const aMapped = SORT_ORDER[a.type] ?? 10;
            const bMapped = SORT_ORDER[b.type] ?? 10;

            if (aMapped < bMapped) {
                return -1;
            } else if (bMapped < aMapped) {
                return 1;
            } else {
                return 0;
            }
        }).map((dataPoint) => {
            return <StatisticsGridItem dataPoint={dataPoint} key={dataPoint.type}/>;
        });

        return (
            <Grid2 container spacing={2}>
                {statistics}
            </Grid2>
        );
    }, [totalStatisticsError, totalStatisticsPending, totalStatisticsState]);
};

const TotalStatistics = (): React.ReactElement => {
    const [supported] = useCapabilitiesSupported(Capability.TotalStatistics);

    return (
        <PaperContainer>
            {supported ? <TotalStatisticsInternal/> : (
                <Typography color="error">This robot does not support total statistics.</Typography>
            )}
        </PaperContainer>
    );
};

const SORT_ORDER = {
    "time": 1,
    "area": 2,
    "count": 3
};

export default TotalStatistics;
