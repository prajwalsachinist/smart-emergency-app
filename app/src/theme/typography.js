import { Platform } from "react-native";

const baseFont = {
  fontFamily: Platform.select({
    web: "Montserrat, sans-serif",
    default: "System",
  }),
};

const typography = {
  title: {
    ...baseFont,
    fontSize: 24,
    fontWeight: "700",
  },
  subtitle: {
    ...baseFont,
    fontSize: 18,
    fontWeight: "700",
  },
  body: {
    ...baseFont,
    fontSize: 14,
    fontWeight: "400",
  },
  caption: {
    ...baseFont,
    fontSize: 12,
    fontWeight: "400",
  },
};

export default typography;
