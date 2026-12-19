import React from "react";
import {useTheme} from "@mui/material";

/*
 * A line-drawn medallion in the style of the Euclido logo.
 *
 * Each tier of an achievement list gets one more side on the inscribed polygon: the first tier is the logo's
 * triangle, the second a square, then a pentagon and so on. From the pentagon on, the matching star polygon is
 * drawn inside it as well. The ring of ticks around the edge has one tick per tier, with the reached ones drawn
 * longer and in ink, so it doubles as a dial of how far along the list this achievement is.
 */

const CENTER = 60;
const OUTER_RADIUS = 56;
const TICK_OUTER = 52.5;
const TICK_INNER_REACHED = 47;
const TICK_INNER_UNREACHED = 49.5;
const CIRCLE_RADIUS = 42;

function polar(radius: number, angle: number): [number, number] {
    // 0 points straight up, angles grow clockwise
    return [
        CENTER + radius * Math.sin(angle),
        CENTER - radius * Math.cos(angle)
    ];
}

function polygonPoints(sides: number, radius: number, step = 1, offset = 0): string {
    const points: Array<string> = [];
    // Visit every step-th vertex, starting at vertex offset
    const visits = sides / gcd(sides, step);

    for (let i = 0; i < visits; i++) {
        const [x, y] = polar(radius, (2 * Math.PI * ((offset + i * step) % sides)) / sides);
        points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
    }

    return points.join(" ");
}

// A star polygon {sides/step}, as several polygons when it is a compound figure such as the hexagram
function starPolygons(sides: number, radius: number, step: number): Array<string> {
    const parts: Array<string> = [];

    for (let offset = 0; offset < gcd(sides, step); offset++) {
        parts.push(polygonPoints(sides, radius, step, offset));
    }

    return parts;
}

function gcd(a: number, b: number): number {
    return b === 0 ? a : gcd(b, a % b);
}

export interface StatisticsBadgeProps {
    /** 1-based position of the achievement in its list, counted from the easiest one. 0 means none reached. */
    tier: number;
    /** How many achievements the list has */
    tierCount: number;
    /** How many tiers have been reached, for the tick ring. Defaults to tier. */
    reachedTiers?: number;
    achieved: boolean;
    size?: number | string;
}

const StatisticsBadge: React.FunctionComponent<StatisticsBadgeProps> = ({
    tier,
    tierCount,
    reachedTiers,
    achieved,
    size = "100%"
}): React.ReactElement => {
    const theme = useTheme();
    const ink = theme.palette.text.primary;
    const faint = theme.palette.text.disabled;
    const lineColor = achieved ? ink : faint;
    // Only the empty medallion, shown before anything is reached, is dashed
    const dash = tier === 0 ? "2 2.5" : undefined;
    const sides = tier + 2;
    const reached = reachedTiers ?? (achieved ? tier : 0);

    const ticks = [];
    for (let i = 0; i < tierCount; i++) {
        const angle = (2 * Math.PI * i) / tierCount;
        const isReached = i < reached;
        const [x1, y1] = polar(TICK_OUTER, angle);
        const [x2, y2] = polar(isReached ? TICK_INNER_REACHED : TICK_INNER_UNREACHED, angle);

        ticks.push(
            <line
                key={i}
                x1={x1.toFixed(2)}
                y1={y1.toFixed(2)}
                x2={x2.toFixed(2)}
                y2={y2.toFixed(2)}
                stroke={isReached ? ink : faint}
                strokeWidth={isReached ? 1.4 : 0.8}
                strokeLinecap="round"
            />
        );
    }

    return (
        <svg
            viewBox="0 0 120 120"
            xmlns="http://www.w3.org/2000/svg"
            style={{width: size, height: "auto", display: "block", overflow: "visible"}}
            role="img"
            aria-hidden={true}
        >
            <circle cx={CENTER} cy={CENTER} r={OUTER_RADIUS} fill="none" stroke={lineColor} strokeWidth={0.6}/>
            {ticks}
            <circle
                cx={CENTER}
                cy={CENTER}
                r={CIRCLE_RADIUS}
                fill="none"
                stroke={lineColor}
                strokeWidth={achieved ? 1.2 : 0.8}
                strokeDasharray={dash}
            />
            {tier > 0 && (
                <>
                    {sides >= 5 && starPolygons(sides, CIRCLE_RADIUS, 2).map((points, i) => (
                        <polygon
                            key={i}
                            points={points}
                            fill="none"
                            stroke={lineColor}
                            strokeWidth={0.6}
                            strokeOpacity={achieved ? 0.55 : 0.7}
                            strokeLinejoin="round"
                            strokeDasharray={dash}
                        />
                    ))}
                    <polygon
                        points={polygonPoints(sides, CIRCLE_RADIUS)}
                        fill="none"
                        stroke={lineColor}
                        strokeWidth={achieved ? 1.2 : 0.8}
                        strokeLinejoin="round"
                        strokeDasharray={dash}
                    />
                </>
            )}
            <circle cx={CENTER} cy={CENTER} r={2.6} fill={lineColor}/>
        </svg>
    );
};

export default StatisticsBadge;
