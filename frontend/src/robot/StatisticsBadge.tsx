import React from "react";
import {Box, Typography} from "@mui/material";
import {ValetudoDataPointType} from "../api";
import {StatisticsAchievement} from "./res/StatisticsAchievements";

const badgeGlyphs: Record<ValetudoDataPointType, React.ReactNode> = {
    time: <path d="M32 21v11l8 5"/>,
    area: <path d="M32 20l12 20H20Z"/>,
    count: <path d="M24 24h16v16H24z M32 24v16 M24 32h16"/>,
};

const StatisticsBadge = ({type, achievement}: {
    type: ValetudoDataPointType;
    achievement?: StatisticsAchievement;
}): React.ReactElement => (
    <Box sx={{display: "grid", justifyItems: "center", gap: 0.75}}>
        <Box component="svg" width={76} height={76} viewBox="0 0 64 64" aria-hidden="true"
            sx={{color: achievement ? "text.primary" : "text.secondary"}}>
            <g fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
                <path d="M32 3l29 29-29 29L3 32Z" strokeDasharray={achievement ? undefined : "2 4"}/>
                <circle cx="32" cy="32" r="20"/>
                {badgeGlyphs[type]}
            </g>
            {achievement && <circle cx="32" cy="52" r="2" fill="currentColor"/>}
        </Box>
        <Typography variant="subtitle1" component="h3" sx={{fontWeight: 500, textAlign: "center"}}>
            {achievement?.title ?? "Not yet achieved"}
        </Typography>
    </Box>
);

export default StatisticsBadge;
