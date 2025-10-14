// src/screens/PremiumAuthScreen.tsx
import React, { useState, useContext } from "react";
import {
  View,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  StatusBar,
  TextInput,
} from "react-native";
import { AuthContext } from "../context/AuthContext";
import { Typography } from "../components";
import { 
  PremiumButton,
  PremiumCard,
  LoadingSpinner
} from "../components/advanced";
import LinearGradient from 'react-native-linear-gradient';
import Animated, { 
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  FadeInDown,
  FadeInUp,
  SlideInLeft,
  SlideInRight
} from 'react-native-reanimated';
import { AdvancedTheme } from "../styles/advancedTheme";
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function PremiumAuthScreen({ navigation }: any) {
  const { signIn } = useContext(AuthContext);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isSignUp, setIsSignUp] = useState<boolean>(false);

  const formScale = useSharedValue(1);
  const backgroundOpacity = useSharedValue(0.1);

  const formAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: formScale.value }],
  }));

  const backgroundAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backgroundOpacity.value,
  }));

  React.useEffect(() => {
    // Subtle breathing animation for background
    backgroundOpacity.value = withRepeat(
      withSequence(
        withTiming(0.2, { duration: 3000 }),
        withTiming(0.1, { duration: 3000 })
      ),
      -1,
      true
    );
  }, []);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please enter both email and password");
      formScale.value = withSequence(
        withSpring(1.05),
        withSpring(0.95),
        withSpring(1)
      );
      return;
    }

    setLoading(true);
    formScale.value = withSpring(0.98);

    try {
      // For now, just use signIn for both cases since signUp is not implemented
      await signIn(email, password);
    } catch (error: any) {
      formScale.value = withSequence(
        withSpring(1.02),
        withSpring(1)
      );
      Alert.alert(
        isSignUp ? "Sign Up Failed" : "Sign In Failed",
        error?.message || "Please try again"
      );
    } finally {
      setLoading(false);
      formScale.value = withSpring(1);
    }
  };

  const toggleMode = () => {
    formScale.value = withSequence(
      withSpring(0.95),
      withSpring(1)
    );
    setIsSignUp(!isSignUp);
  };

  const FloatingElement = ({ 
    size = 80, 
    color = AdvancedTheme.colors.primary[200],
    top,
    left,
    delay = 0
  }: any) => {
    const translateY = useSharedValue(0);

    React.useEffect(() => {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-20, { duration: 3000 }),
          withTiming(20, { duration: 3000 })
        ),
        -1,
        true
      );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: translateY.value }],
    }));

    return (
      <Animated.View
        entering={FadeInUp.delay(delay).duration(1000)}
        style={[
          {
            position: 'absolute',
            top,
            left,
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: 0.1,
          },
          animatedStyle
        ]}
      />
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Background Gradient */}
      <LinearGradient
        colors={AdvancedTheme.colors.primary.gradient}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      />

      {/* Animated Background Elements */}
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, backgroundAnimatedStyle]}>
        <FloatingElement size={120} top={100} left={-30} delay={0} />
        <FloatingElement size={80} top={200} left={screenWidth - 50} delay={500} />
        <FloatingElement size={60} top={400} left={50} delay={1000} />
        <FloatingElement size={100} top={500} left={screenWidth - 80} delay={1500} />
        <FloatingElement size={40} top={700} left={screenWidth / 2} delay={2000} />
      </Animated.View>

      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView 
          contentContainerStyle={{ 
            flexGrow: 1,
            justifyContent: 'center',
            padding: AdvancedTheme.spacing.xl,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <Animated.View 
            entering={FadeInDown.delay(200).duration(800)}
            style={{ 
              alignItems: 'center', 
              marginBottom: AdvancedTheme.spacing['3xl'] 
            }}
          >
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: AdvancedTheme.spacing.lg,
              ...AdvancedTheme.shadows.colored.primary.lg,
            }}>
              <Icon name="airplanemode-active" size={40} color="white" />
            </View>
            
            <Typography 
              variant="h1" 
              style={{ 
                color: 'white', 
                textAlign: 'center',
                marginBottom: AdvancedTheme.spacing.sm,
              }}
            >
              Vacafy
            </Typography>
            
            <Typography 
              variant="body" 
              style={{ 
                color: 'rgba(255, 255, 255, 0.8)', 
                textAlign: 'center',
                fontSize: 18,
              }}
            >
              Your premium travel companion
            </Typography>
          </Animated.View>

          {/* Auth Form */}
          <Animated.View 
            entering={SlideInLeft.delay(400).duration(800)}
            style={[formAnimatedStyle]}
          >
            <PremiumCard 
              variant="glass" 
              size="lg"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderColor: 'rgba(255, 255, 255, 0.2)',
              }}
            >
              <Typography 
                variant="h2" 
                style={{ 
                  color: 'white', 
                  textAlign: 'center',
                  marginBottom: AdvancedTheme.spacing.xl,
                }}
              >
                {isSignUp ? 'Create Account' : 'Welcome Back'}
              </Typography>

              {/* Email Input */}
              <Animated.View 
                entering={SlideInRight.delay(600).duration(600)}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: AdvancedTheme.borderRadius.lg,
                  marginBottom: AdvancedTheme.spacing.lg,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                }}
              >
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: AdvancedTheme.spacing.lg,
                  paddingVertical: AdvancedTheme.spacing.md,
                }}>
                  <Icon name="email" size={20} color="rgba(255, 255, 255, 0.7)" style={{ marginRight: 12 }} />
                  <TextInput 
                    style={{ 
                      color: 'white', 
                      flex: 1,
                      fontSize: 16,
                    }}
                    onChangeText={setEmail}
                    value={email}
                    placeholder="Email address"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </Animated.View>

              {/* Password Input */}
              <Animated.View 
                entering={SlideInRight.delay(700).duration(600)}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: AdvancedTheme.borderRadius.lg,
                  marginBottom: AdvancedTheme.spacing.xl,
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                }}
              >
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: AdvancedTheme.spacing.lg,
                  paddingVertical: AdvancedTheme.spacing.md,
                }}>
                  <Icon name="lock" size={20} color="rgba(255, 255, 255, 0.7)" style={{ marginRight: 12 }} />
                  <TextInput 
                    style={{ 
                      color: 'white', 
                      flex: 1,
                      fontSize: 16,
                    }}
                    onChangeText={setPassword}
                    value={password}
                    placeholder="Password"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    secureTextEntry
                  />
                </View>
              </Animated.View>

              {/* Auth Button */}
              <Animated.View entering={FadeInUp.delay(800).duration(600)}>
                {loading ? (
                  <View style={{
                    height: 56,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                    <LoadingSpinner variant="spinner" size="md" color="white" />
                  </View>
                ) : (
                  <PremiumButton
                    title={isSignUp ? 'Create Account' : 'Sign In'}
                    variant="glass"
                    size="lg"
                    fullWidth
                    onPress={handleAuth}
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.2)',
                      borderColor: 'rgba(255, 255, 255, 0.3)',
                    }}
                  />
                )}
              </Animated.View>

              {/* Toggle Mode */}
              <Animated.View 
                entering={FadeInUp.delay(900).duration(600)}
                style={{
                  alignItems: 'center',
                  marginTop: AdvancedTheme.spacing.xl,
                }}
              >
                <Typography 
                  variant="body" 
                  style={{ 
                    color: 'rgba(255, 255, 255, 0.7)',
                    marginBottom: AdvancedTheme.spacing.md,
                  }}
                >
                  {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                </Typography>
                
                <PremiumButton
                  title={isSignUp ? 'Sign In' : 'Sign Up'}
                  variant="ghost"
                  size="md"
                  onPress={toggleMode}
                  style={{
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  }}
                />
              </Animated.View>
            </PremiumCard>
          </Animated.View>

          {/* Demo Access */}
          <Animated.View 
            entering={FadeInUp.delay(1000).duration(600)}
            style={{
              alignItems: 'center',
              marginTop: AdvancedTheme.spacing.xl,
            }}
          >
            <Typography 
              variant="caption" 
              style={{ 
                color: 'rgba(255, 255, 255, 0.6)',
                textAlign: 'center',
                marginBottom: AdvancedTheme.spacing.md,
              }}
            >
              For demo purposes, you can use any email/password
            </Typography>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}