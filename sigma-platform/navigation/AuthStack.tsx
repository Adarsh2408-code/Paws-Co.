import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CreateProfileScreen from "../features/auth/screens/CreateProfileScreen";
import BusinessCreateProfileScreen from "../features/auth/screens/BusinessCreateProfileScreen";
import BusinessPaywallScreen from "../features/auth/screens/BusinessPaywallScreen";
import ForgotPasswordScreen from "../features/auth/screens/ForgotPasswordScreen";
import ResetPasswordScreen from "../features/auth/screens/ResetPasswordScreen";
import LoginScreen from "../features/auth/screens/LoginScreen";
import OtpVerificationScreen from "../features/auth/screens/OtpVerificationScreen";
import SignupScreen from "../features/auth/screens/SignupScreen";
import SplashScreen from "../features/auth/screens/SplashScreen";
import type { AuthStackParamList } from "./types";

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
      <Stack.Screen name="CreateProfile" component={CreateProfileScreen} />
      <Stack.Screen name="BusinessCreateProfile" component={BusinessCreateProfileScreen} />
      <Stack.Screen name="BusinessPaywall" component={BusinessPaywallScreen} />
    </Stack.Navigator>
  );
}
