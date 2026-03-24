import { Redirect } from "expo-router";

import DemoLoginScreen from "./src/screens/DemoLoginScreen";
import { useAuth } from "./src/state/AuthContext";

export default function LoginRoute() {
  const { currentUser } = useAuth();

  if (currentUser?.role === "operator") {
    return <Redirect href="/(operator)" />;
  }

  if (currentUser?.role === "responder") {
    return <Redirect href="/(responder)" />;
  }

  return <DemoLoginScreen />;
}
