import {alpha, PaletteMode, ThemeOptions} from "@mui/material";

/*
 * Euclido's look: ink on paper, thin lines, plain geometry.
 *
 * Everything here is driven by the palette below, so light and dark mode share one set of rules: surfaces are flat
 * and separated by hairlines instead of shadows, corners are nearly square, the primary colour is the ink colour
 * itself (black in light mode, off-white in dark mode). Selected toggles get a thin ink underline, and coloured
 * action buttons are drawn as outlines.
 * The page sits a shade behind the cards in both modes. Text stays in sentence case, buttons included.
 */

export const EUCLIDO_INK = {
    light: {
        ink: "#111111",
        inkSoft: "#5f5f5f",
        paper: "#ffffff",
        page: "#f7f7f5",
        hairline: "rgba(17, 17, 17, 0.14)",
        hairlineStrong: "rgba(17, 17, 17, 0.32)",
    },
    dark: {
        ink: "#ececec",
        inkSoft: "#a3a3a3",
        paper: "#121212",
        page: "#0a0a0a",
        hairline: "rgba(236, 236, 236, 0.14)",
        hairlineStrong: "rgba(236, 236, 236, 0.34)",
    }
};

export const EUCLIDO_RADIUS = 2;

export const createEuclidoThemeOptions = (mode: PaletteMode): ThemeOptions => {
    const c = EUCLIDO_INK[mode];
    const light = mode === "light";
    const focusRing = {outline: `1.5px solid ${c.ink}`, outlineOffset: 2};

    return {
        shape: {
            borderRadius: EUCLIDO_RADIUS
        },
        palette: {
            mode: mode,
            primary: {
                main: c.ink,
                contrastText: c.paper
            },
            secondary: {
                main: c.inkSoft,
                contrastText: c.paper
            },
            error: {
                main: light ? "#c0392b" : "#e06c5a"
            },
            warning: {
                main: light ? "#b7791f" : "#d9a441"
            },
            success: {
                main: light ? "#3d7a37" : "#7fb571"
            },
            info: {
                main: light ? "#3a6a99" : "#82a9cf"
            },
            text: {
                primary: c.ink,
                secondary: c.inkSoft
            },
            background: {
                default: c.page,
                paper: c.paper
            },
            divider: c.hairline,
            action: {
                selected: alpha(c.ink, 0.08),
                hover: alpha(c.ink, 0.05)
            }
        },
        typography: {
            fontFamily: "\"IBM Plex Sans\", \"Helvetica\", sans-serif",
            fontSize: 15,
            h1: {fontWeight: 300, letterSpacing: "0.02em"},
            h2: {fontWeight: 300, letterSpacing: "0.02em"},
            h3: {fontWeight: 300, letterSpacing: "0.02em"},
            h4: {fontWeight: 300, letterSpacing: "0.02em"},
            h5: {fontWeight: 300, letterSpacing: "0.02em"},
            h6: {fontWeight: 400, letterSpacing: "0.04em"},
            subtitle1: {fontWeight: 400, letterSpacing: "0.02em"},
            button: {fontWeight: 500, letterSpacing: "0.02em", textTransform: "none"},
            overline: {
                // Status words arrive in lower or upper case; show them in sentence case
                fontWeight: 500,
                letterSpacing: "0.06em",
                textTransform: "lowercase",
                display: "inline-block",
                "&::first-letter": {
                    textTransform: "uppercase"
                }
            }
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        scrollbarWidth: "thin",
                        scrollbarColor: `${c.hairlineStrong} transparent`
                    },
                    ":focus-visible": focusRing,
                    "::selection": {
                        backgroundColor: c.ink,
                        color: c.paper
                    }
                }
            },
            MuiPaper: {
                styleOverrides: {
                    root: {
                        backgroundImage: "none",
                        boxShadow: "none",
                        border: `1px solid ${c.hairline}`
                    }
                }
            },
            MuiAppBar: {
                defaultProps: {
                    elevation: 0,
                    color: "inherit"
                },
                styleOverrides: {
                    root: {
                        backgroundColor: c.paper,
                        color: c.ink,
                        border: "none",
                        borderBottom: `1px solid ${c.hairline}`
                    }
                }
            },
            MuiDrawer: {
                styleOverrides: {
                    paper: {
                        border: "none",
                        borderRight: `1px solid ${c.hairline}`
                    }
                }
            },
            MuiDialog: {
                styleOverrides: {
                    paper: {
                        border: `1px solid ${c.hairlineStrong}`
                    }
                }
            },
            MuiDialogTitle: {
                styleOverrides: {
                    root: {
                        fontWeight: 300,
                        letterSpacing: "0.04em"
                    }
                }
            },
            MuiBackdrop: {
                styleOverrides: {
                    root: {
                        // Leave the invisible backdrops of menus and popovers alone
                        "&:not(.MuiBackdrop-invisible)": {
                            backgroundColor: light ? "rgba(255, 255, 255, 0.72)" : "rgba(0, 0, 0, 0.72)"
                        }
                    }
                }
            },
            MuiAccordion: {
                styleOverrides: {
                    root: {
                        "&::before": {
                            display: "none"
                        }
                    }
                }
            },
            MuiButtonBase: {
                styleOverrides: {
                    root: {
                        "&.Mui-focusVisible": focusRing
                    }
                }
            },
            MuiButton: {
                defaultProps: {
                    disableElevation: true
                },
                styleOverrides: {
                    root: ({ownerState, theme}) => {
                        const color = ownerState.color;

                        // Coloured solid buttons (such as Reset or Dismiss on events) are drawn as thin outlines
                        if (
                            ownerState.variant === "contained" &&
                            (color === "warning" || color === "error" || color === "success" || color === "info")
                        ) {
                            const main = theme.palette[color].main;

                            return {
                                borderRadius: EUCLIDO_RADIUS,
                                backgroundColor: "transparent",
                                color: main,
                                boxShadow: `inset 0 0 0 1px ${main}`,
                                "&:hover": {
                                    backgroundColor: alpha(main, 0.08),
                                    boxShadow: `inset 0 0 0 1px ${main}`
                                }
                            };
                        }

                        return {
                            borderRadius: EUCLIDO_RADIUS
                        };
                    },
                    outlined: {
                        borderColor: c.hairlineStrong
                    }
                }
            },
            MuiButtonGroup: {
                defaultProps: {
                    disableElevation: true
                },
                styleOverrides: {
                    // Same thin outline as single coloured buttons, drawn once around the whole group
                    root: ({ownerState, theme}) => {
                        const color = ownerState.color;

                        if (
                            ownerState.variant === "contained" &&
                            (color === "warning" || color === "error" || color === "success" || color === "info")
                        ) {
                            const main = theme.palette[color].main;

                            return {
                                boxShadow: `inset 0 0 0 1px ${main}`,
                                "& .MuiButtonGroup-grouped": {
                                    boxShadow: "none",
                                    borderColor: alpha(main, 0.5)
                                },
                                "& .MuiButtonGroup-grouped:hover": {
                                    boxShadow: "none"
                                }
                            };
                        }

                        return {};
                    }
                }
            },
            MuiToggleButton: {
                styleOverrides: {
                    root: {
                        borderColor: c.hairlineStrong,
                        letterSpacing: "0.02em",
                        textTransform: "none",
                        // Selected is a faint tint with a thin ink line underneath, not a solid block
                        "&.Mui-selected, &.Mui-selected:hover": {
                            backgroundColor: alpha(c.ink, 0.06),
                            color: c.ink,
                            boxShadow: `inset 0 -1.5px 0 ${c.ink}`
                        },
                        "&.Mui-selected.Mui-disabled": {
                            color: c.inkSoft
                        }
                    }
                }
            },
            MuiFab: {
                defaultProps: {
                    disableRipple: false
                },
                styleOverrides: {
                    root: {
                        boxShadow: "none",
                        border: `1px solid ${c.hairlineStrong}`,
                        "&:active": {
                            boxShadow: "none"
                        }
                    }
                }
            },
            MuiChip: {
                styleOverrides: {
                    root: {
                        borderRadius: EUCLIDO_RADIUS
                    }
                }
            },
            MuiTooltip: {
                styleOverrides: {
                    tooltip: {
                        backgroundColor: c.ink,
                        color: c.paper,
                        borderRadius: EUCLIDO_RADIUS,
                        letterSpacing: "0.03em"
                    },
                    arrow: {
                        color: c.ink
                    }
                }
            },
            MuiLinearProgress: {
                styleOverrides: {
                    root: {
                        height: 2,
                        borderRadius: 0,
                        backgroundColor: c.hairline
                    },
                    bar: {
                        borderRadius: 0
                    }
                }
            },
            MuiCircularProgress: {
                defaultProps: {
                    thickness: 2
                }
            },
            MuiSlider: {
                styleOverrides: {
                    rail: {
                        height: 1,
                        opacity: 1,
                        backgroundColor: c.hairlineStrong
                    },
                    track: {
                        height: 2,
                        border: "none"
                    },
                    thumb: {
                        width: 14,
                        height: 14,
                        backgroundColor: c.paper,
                        border: `1.5px solid ${c.ink}`,
                        "&:hover, &.Mui-focusVisible, &.Mui-active": {
                            boxShadow: `0 0 0 6px ${alpha(c.ink, 0.1)}`
                        },
                        "&::before": {
                            boxShadow: "none"
                        }
                    },
                    mark: {
                        width: 1,
                        height: 6,
                        backgroundColor: c.hairlineStrong
                    }
                }
            },
            MuiSwitch: {
                styleOverrides: {
                    root: {
                        width: 52,
                        height: 34,
                        padding: 9
                    },
                    switchBase: {
                        padding: 12,
                        color: c.inkSoft,
                        "&.Mui-checked": {
                            transform: "translateX(18px)",
                            color: c.paper,
                            "& + .MuiSwitch-track": {
                                backgroundColor: c.ink,
                                borderColor: c.ink,
                                opacity: 1
                            }
                        },
                        "&.Mui-disabled": {
                            color: c.hairlineStrong
                        },
                        "&.Mui-disabled + .MuiSwitch-track": {
                            opacity: 0.4
                        },
                        "&.Mui-checked.Mui-disabled": {
                            color: c.paper
                        }
                    },
                    thumb: {
                        width: 10,
                        height: 10,
                        boxShadow: "none"
                    },
                    track: {
                        borderRadius: 8,
                        border: `1px solid ${c.hairlineStrong}`,
                        backgroundColor: "transparent",
                        opacity: 1,
                        boxSizing: "border-box"
                    }
                }
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    notchedOutline: {
                        borderColor: c.hairlineStrong
                    }
                }
            },
            MuiAvatar: {
                styleOverrides: {
                    colorDefault: {
                        backgroundColor: "transparent",
                        color: c.ink,
                        border: `1px solid ${c.hairlineStrong}`
                    }
                }
            },
            MuiListSubheader: {
                styleOverrides: {
                    root: {
                        fontSize: "0.8rem",
                        fontWeight: 500,
                        letterSpacing: "0.04em",
                        color: c.inkSoft
                    }
                }
            },
            MuiListItemButton: {
                styleOverrides: {
                    root: {
                        "&.Mui-selected": {
                            boxShadow: `inset 2px 0 0 ${c.ink}`
                        }
                    }
                }
            },
            MuiListItemIcon: {
                styleOverrides: {
                    root: {
                        color: c.ink
                    }
                }
            },
            MuiTabs: {
                styleOverrides: {
                    indicator: {
                        height: 1.5
                    }
                }
            },
            MuiBadge: {
                styleOverrides: {
                    badge: {
                        borderRadius: EUCLIDO_RADIUS,
                        fontWeight: 500
                    }
                }
            },
            MuiSkeleton: {
                styleOverrides: {
                    root: {
                        borderRadius: EUCLIDO_RADIUS
                    }
                }
            },
            MuiAlert: {
                styleOverrides: {
                    root: {
                        borderRadius: EUCLIDO_RADIUS
                    }
                }
            }
        }
    };
};
