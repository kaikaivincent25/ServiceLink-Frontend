

import React, { useContext } from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthContext } from '../context/AuthContext';

import HomeScreen            from '../screens/app/HomeScreen';
import JobsScreen            from '../screens/app/JobsScreen';
import ProfileScreen         from '../screens/app/ProfileScreen';
import ProviderProfileScreen from '../screens/app/ProviderProfileScreen';
import CreateBookingScreen   from '../screens/app/CreateBookingScreen';
import CategoryListingScreen from '../screens/app/CategoryListingScreen';
import CreateGigScreen       from '../screens/app/CreateGigScreen';
import VerificationScreen    from '../screens/app/VerificationScreen';
import PlanSelectionScreen   from '../screens/app/PlanSelectionScreen';
import SuccessScreen         from '../screens/app/SuccessScreen';

const Tab       = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();

// ── Pill height constant — used both in the bar and the screen offset ─────────
const PILL_HEIGHT    = 64;   // height of the white floating pill itself
const BAR_EXTRA_PAD  = 8;    // gap between pill bottom and safe area

// ── Home Stack ────────────────────────────────────────────────────────────────
const HomeStackScreen = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="HomeMain"        component={HomeScreen} />
    <HomeStack.Screen name="Profile"         component={ProfileScreen} />
    <HomeStack.Screen name="CategoryListing" component={CategoryListingScreen} />
    <HomeStack.Screen name="ProviderProfile" component={ProviderProfileScreen} />
    <HomeStack.Screen name="CreateBooking"   component={CreateBookingScreen} />
    <HomeStack.Screen name="CreateGig"       component={CreateGigScreen}     options={{ title: 'Add New Gig' }} />
    <HomeStack.Screen name="PlanSelection"   component={PlanSelectionScreen} options={{ title: 'Choose Subscription Plan' }} />
    <HomeStack.Screen name="Verification"    component={VerificationScreen}  options={{ title: 'Payment Verification' }} />
    <HomeStack.Screen name="Success"         component={SuccessScreen}       options={{ title: 'Subscription Success' }} />
  </HomeStack.Navigator>
);

// ── Custom Tab Bar ─────────────────────────────────────────────────────────────
const CustomTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useContext(AuthContext);

  const TAB_CONFIG = {
    Home: {
      icon:       'home-variant-outline',
      iconActive: 'home-variant',
      label:      user?.user_type === 'PROVIDER' ? 'Dashboard' : 'Home',
    },
    Jobs: {
      icon:       'briefcase-outline',
      iconActive: 'briefcase',
      label:      user?.user_type === 'PROVIDER' ? 'Requests' : 'My Jobs',
      badge:      3,
    },
    Profile: {
      icon:       'account-outline',
      iconActive: 'account',
      label:      'Profile',
    },
  };

  // Total bar height: pill + gap above safe area + safe area itself
  const totalBarHeight = PILL_HEIGHT + BAR_EXTRA_PAD + insets.bottom;

  return (
    <View style={[styles.tabBarOuter, { height: totalBarHeight, paddingBottom: insets.bottom + BAR_EXTRA_PAD }]}>
      <View style={styles.tabBarInner}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config    = TAB_CONFIG[route.name] || {};
          const iconName  = isFocused ? config.iconActive : config.icon;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={descriptors[route.key].options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.8}
              style={styles.tabItem}
            >
              {isFocused ? (
                <View style={styles.activePill}>
                  <MaterialCommunityIcons name={iconName} size={20} color="#FFF" />
                  <Text style={styles.activeLabel}>{config.label}</Text>
                </View>
              ) : (
                <View style={styles.inactiveTab}>
                  <MaterialCommunityIcons name={iconName} size={22} color="#94A3B8" />
                  {config.badge && !isFocused && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{config.badge}</Text>
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// ── App Navigator ─────────────────────────────────────────────────────────────
const AppNavigator = () => {
  const insets = useSafeAreaInsets();

  
  const tabBarHeight = PILL_HEIGHT + BAR_EXTRA_PAD + insets.bottom;

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // This is the critical fix — reserves the correct height at the
        // bottom of every screen so content never goes under the bar.
        tabBarStyle: {
          height: tabBarHeight,
        },
      }}
    >
      <Tab.Screen name="Home"    component={HomeStackScreen} />
      <Tab.Screen name="Jobs"    component={JobsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export default AppNavigator;

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  tabBarOuter: {
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 24,
    // Make sure the bar sits on top of all content
    zIndex: 100,
    elevation: 100,
  },

  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingVertical: 10,
    paddingHorizontal: 16,
    width: '100%',
    height: PILL_HEIGHT,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 16,
  },

  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1A3C6E',
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 24,
  },
  activeLabel: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  inactiveTab: {
    position: 'relative',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  badgeText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '800',
  },
});