/**
 * The shipped brand icon maps, as data. Imported, never read off disk:
 * the bundle inlines them, so the packaged plugin carries its own copy.
 */
export const MINIMAL_ICONS = {
  "library": "tabler",
  "style": "outline",
  "icons": {
    "arrow-down": "arrow-down",
    "arrow-left": "arrow-left",
    "arrow-right": "arrow-right",
    "arrow-up": "arrow-up",
    "calendar": "calendar",
    "check": "check",
    "check-circle": "circle-check",
    "chevron-down": "chevron-down",
    "chevron-left": "chevron-left",
    "chevron-right": "chevron-right",
    "chevron-up": "chevron-up",
    "clock": "clock",
    "close": "x",
    "copy": "copy",
    "dots": "dots",
    "download": "download",
    "edit": "pencil",
    "error": "alert-circle",
    "external": "external-link",
    "eye": "eye",
    "eye-off": "eye-off",
    "filter": "filter",
    "heart": "heart",
    "home": "home",
    "info": "info-circle",
    "lock": "lock",
    "menu": "menu-2",
    "minus": "minus",
    "moon": "moon",
    "plus": "plus",
    "refresh": "refresh",
    "search": "search",
    "settings": "settings",
    "star": "star",
    "sun": "sun",
    "trash": "trash",
    "upload": "upload",
    "user": "user",
    "warning": "alert-triangle",
    "x-circle": "circle-x"
  }
} as const;

export const PH_ICONS = {
  "$schema": "spin-icons-mapping",
  "set": "ph",
  "styles": [
    "regular",
    "bold",
    "duotone",
    "fill",
    "light",
    "thin"
  ],
  "suffixes": {
    "regular": "",
    "bold": "-bold",
    "duotone": "-duotone",
    "fill": "-fill",
    "light": "-light",
    "thin": "-thin"
  }
} as const;

export const TABLER_ICONS = {
  "$schema": "spin-icons-mapping",
  "set": "tabler",
  "styles": [
    "outline",
    "filled"
  ],
  "suffixes": {
    "outline": "",
    "filled": "-filled"
  }
} as const;
