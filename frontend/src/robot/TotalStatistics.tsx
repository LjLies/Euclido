import React from "react";
import {
    Box,
    Button,
    Card,
    Dialog, DialogActions, DialogContent,
    DialogTitle,
    Divider,
    Grid2,
    IconButton,
    LinearProgress,
    Skeleton,
    Typography,
} from "@mui/material";
import {Capability, useTotalStatisticsQuery, ValetudoDataPoint} from "../api";
import {useCapabilitiesSupported} from "../CapabilitiesProvider";
import PaperContainer from "../components/PaperContainer";
import {getFriendlyStatName, getHumanReadableStatValue} from "../utils";
import {History as HistoryIcon} from "@mui/icons-material";
import {StatisticsAchievement, statisticsAchievements} from "./res/StatisticsAchievements";
import StatisticsBadge from "./res/StatisticsBadge";
import {useIsMobileView} from "../hooks";

const badgeTitleSx = {
    fontSize: "0.78rem",
    fontWeight: 500,
    letterSpacing: "0.22em",
    textTransform: "uppercase",
    textAlign: "center",
    lineHeight: 1.4
} as const;

const statLabelSx = {
    fontSize: "0.7rem",
    fontWeight: 500,
    letterSpacing: "0.18em",
    textTransform: "uppercase",
    color: "text.secondary"
} as const;

const StatisticsGridItem: React.FunctionComponent<{ dataPoint: ValetudoDataPoint}> = ({ dataPoint}): React.ReactElement => {
    const [overviewDialogOpen, setOverviewDialogOpen] = React.useState(false);
    const mobileView = useIsMobileView();

    // Ordered from the hardest to the easiest
    const achievements = statisticsAchievements[dataPoint.type];
    const tierCount = achievements.length;
    const mostRecentIndex = achievements.findIndex(achievement => {
        return dataPoint.value >= achievement.value;
    });
    const mostRecentAchievement = mostRecentIndex === -1 ? undefined : achievements[mostRecentIndex];
    const reachedTiers = mostRecentIndex === -1 ? 0 : tierCount - mostRecentIndex;
    const nextAchievement = mostRecentIndex === -1 ? achievements[tierCount - 1] : achievements[mostRecentIndex - 1];
    const nextProgress = nextAchievement ? Math.min(100, (dataPoint.value / nextAchievement.value) * 100) : 100;

    return (
        <>
            <Grid2 size={{xs: 12, sm:4}} style={{userSelect: "none"}}>
                <Card style={{height: "100%"}}>
                    <Box sx={{display: "flex", flexDirection: "column", height: "100%", p: 2.5}}>
                        <Box sx={{width: {xs: "56%", sm: "72%"}, maxWidth: 220, mx: "auto", mt: 1, mb: 2.5}}>
                            <StatisticsBadge
                                tier={reachedTiers}
                                tierCount={tierCount}
                                achieved={mostRecentAchievement !== undefined}
                            />
                        </Box>
                        <Typography sx={badgeTitleSx} color={mostRecentAchievement ? "text.primary" : "text.disabled"}>
                            {mostRecentAchievement?.title ?? "No achievement yet"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{textAlign: "center", mt: 1, mb: 2.5, minHeight: "2.6em"}}>
                            {mostRecentAchievement?.description ?? ""}
                        </Typography>

                        <Divider sx={{mt: "auto"}}/>

                        <Grid2 container alignItems="flex-end" sx={{pt: 2}}>
                            <Grid2 size="grow">
                                <Typography sx={statLabelSx}>
                                    {`Total ${getFriendlyStatName(dataPoint)}`}
                                </Typography>
                                <Typography variant="h4" component="div" sx={{fontWeight: 300, mt: 0.5}}>
                                    {getHumanReadableStatValue(dataPoint)}
                                </Typography>
                            </Grid2>
                            <Grid2>
                                <IconButton
                                    onClick={() => {
                                        setOverviewDialogOpen(true);
                                    }}
                                    title="Achievement Overview"
                                >
                                    <HistoryIcon/>
                                </IconButton>
                            </Grid2>
                        </Grid2>

                        <Box sx={{mt: 2}}>
                            <Grid2 container justifyContent="space-between" sx={{mb: 0.75}}>
                                <Typography sx={statLabelSx}>
                                    {nextAchievement ? `Next: ${nextAchievement.title}` : "All achieved"}
                                </Typography>
                                <Typography sx={statLabelSx}>
                                    {`${reachedTiers} / ${tierCount}`}
                                </Typography>
                            </Grid2>
                            <LinearProgress variant="determinate" value={nextProgress}/>
                        </Box>
                    </Box>
                </Card>
            </Grid2>
            <Dialog
                open={overviewDialogOpen}
                onClose={() => {
                    setOverviewDialogOpen(false);
                }}
                fullScreen={mobileView}
                maxWidth="md"
            >
                <DialogTitle style={{userSelect: "none"}}>
                    {getFriendlyStatName(dataPoint)} Achievements
                </DialogTitle>

                <DialogContent dividers>
                    <Grid2 container spacing={2}>
                        {[...achievements].reverse().map((achievement, i) => {
                            const notYetAchievedAchievement : StatisticsAchievement = {
                                value: achievement.value,
                                title: "?",
                                description: "Not yet achieved"
                            };
                            const achieved = dataPoint.value >= achievement.value;
                            const achievementToDisplay = achieved ? achievement : notYetAchievedAchievement;

                            return (
                                <Grid2 size={{xs: 6, sm:4}} style={{userSelect: "none"}} key={`${dataPoint.type}_overview_${i}`}>
                                    <Card style={{height: "100%"}}>
                                        <Box sx={{display: "flex", flexDirection: "column", height: "100%", p: 2}}>
                                            <Box sx={{width: "70%", maxWidth: 160, mx: "auto", mt: 0.5, mb: 2}}>
                                                <StatisticsBadge
                                                    tier={i + 1}
                                                    tierCount={tierCount}
                                                    reachedTiers={achieved ? i + 1 : 0}
                                                    achieved={achieved}
                                                />
                                            </Box>
                                            <Typography sx={badgeTitleSx} color={achieved ? "text.primary" : "text.disabled"}>
                                                {achievementToDisplay.title}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary" sx={{textAlign: "center", mt: 1}}>
                                                {achievementToDisplay.description}
                                            </Typography>
                                            {
                                                achieved && <Box sx={{mt: "auto", pt: 2, textAlign: "center"}}>
                                                    <Typography sx={statLabelSx}>
                                                        Achieved at
                                                    </Typography>
                                                    <Typography variant="body1" sx={{fontWeight: 300}}>
                                                        {
                                                            getHumanReadableStatValue({
                                                                type: dataPoint.type,
                                                                value: achievementToDisplay.value,
                                                                timestamp: dataPoint.timestamp
                                                            })
                                                        }
                                                    </Typography>
                                                </Box>
                                            }
                                        </Box>
                                    </Card>
                                </Grid2>
                            );
                        })}
                    </Grid2>

                </DialogContent>
                <DialogActions>
                    <Button onClick={() => {
                        setOverviewDialogOpen(false);
                    }}>Close</Button>
                </DialogActions>
            </Dialog>
        </>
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

        const statistics = totalStatisticsState.sort((a, b) => {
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
