import {alpha, PaletteMode, ThemeOptions} from "@mui/material";

export const euclidoTheme = (mode: PaletteMode): ThemeOptions => {
    const dark = mode === "dark";
    const ink = dark ? "#f2f2f0" : "#161616";
    const paper = dark ? "#191919" : "#ffffff";
    const rule = alpha(ink, 0.22);
    const focusRing = {outline: `2px solid ${ink}`, outlineOffset: 2};

    return {
        palette: {
            mode: mode,
            primary: {main: ink, contrastText: paper},
            secondary: {main: dark ? "#bebebb" : "#505050", contrastText: paper},
            background: {default: dark ? "#111111" : "#f7f7f5", paper: paper},
            text: {primary: ink, secondary: dark ? "#b5b5b2" : "#5c5c5c"},
            divider: rule,
        },
        shape: {borderRadius: 4},
        typography: {
            fontFamily: '"IBM Plex Sans", "Helvetica", sans-serif',
            fontSize: 15,
            h5: {fontWeight: 500, letterSpacing: "-0.025em"},
            h6: {fontWeight: 500, letterSpacing: "-0.015em"},
            button: {textTransform: "none", fontWeight: 500},
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    ":focus-visible": focusRing,
                },
            },
            MuiPaper: {
                defaultProps: {elevation: 0},
                styleOverrides: {root: {backgroundImage: "none", border: `1px solid ${rule}`}},
            },
            MuiAppBar: {
                defaultProps: {color: "inherit", elevation: 0},
                styleOverrides: {
                    root: {backgroundColor: paper, border: 0, borderBottom: `1px solid ${rule}`},
                },
            },
            MuiButtonBase: {
                styleOverrides: {
                    root: {"&.Mui-focusVisible": focusRing},
                },
            },
            MuiButton: {
                defaultProps: {disableElevation: true},
            },
            MuiIconButton: {
                styleOverrides: {root: {borderRadius: 4}},
            },
            MuiListItemButton: {
                styleOverrides: {
                    root: {
                        borderInlineStart: "2px solid transparent",
                        "&.Mui-selected": {borderInlineStartColor: ink},
                    },
                },
            },
        },
    };
};
