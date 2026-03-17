/**
 * AppNavigator.js
 *
 * Redesigned with a custom floating tab bar that matches the app's
 * "Premium Service Card" design system:
 * — Floating pill-shaped tab bar with navy active state
 * — Active tab shows a filled navy pill with white icon + label
 * — Inactive tabs show just the icon in grey
 * — Gold (#F5A623) notification badge on the Jobs tab
 * — Subtle shadow elevation so the bar floats above content
 *
 * ALL original navigation logic preserved:
 *  HomeStackScreen, screen registrations, user_type-aware labels,
 *  useSafeAreaInsets for bottom padding
 */

import React, { useContext } from 'react';
import { View, TouchableOpacity, StyleSheet, Text, Animated } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthContext } from '../context/AuthContext';

import HomeScreen           from '../screens/app/HomeScreen';
import JobsScreen           from '../screens/app/JobsScreen';
import ProfileScreen        from '../screens/app/ProfileScreen';
import ProviderProfileScreen from '../screens/app/ProviderProfileScreen';
import CreateBookingScreen  from '../screens/app/CreateBookingScreen';
import CategoryListingScreen from '../screens/app/CategoryListingScreen';
import CreateGigScreen      from '../screens/app/CreateGigScreen';
import VerificationScreen   from '../screens/app/VerificationScreen';
import PlanSelectionScreen  from '../screens/app/PlanSelectionScreen';
import SuccessScreen        from '../screens/app/SuccessScreen';

const Tab     = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();

// ── Home Stack ────────────────────────────────────────────────────────────────
// Unchanged — registers all screens reachable from the Home tab
const HomeStackScreen = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="HomeMain"       component={HomeScreen} />
    <HomeStack.Screen name="Profile"        component={ProfileScreen} />
    <HomeStack.Screen name="CategoryListing" component={CategoryListingScreen} />
    <HomeStack.Screen name="ProviderProfile" component={ProviderProfileScreen} />
    <HomeStack.Screen name="CreateBooking"  component={CreateBookingScreen} />
    <HomeStack.Screen name="CreateGig"      component={CreateGigScreen}      options={{ title: 'Add New Gig' }} />
    <HomeStack.Screen name="PlanSelection"  component={PlanSelectionScreen}  options={{ title: 'Choose Subscription Plan' }} />
    <HomeStack.Screen name="Verification"   component={VerificationScreen}   options={{ title: 'Payment Verification' }} />
    <HomeStack.Screen name="Success"        component={SuccessScreen}        options={{ title: 'Subscription Success' }} />
  </HomeStack.Navigator>
);

// ── Custom Tab Bar ─────────────────────────────────────────────────────────────
/**
 * CustomTabBar replaces the default React Navigation tab bar.
 *
 * It receives the standard `state`, `descriptors`, and `navigation` props
 * automatically from React Navigation when passed as `tabBar` prop.
 *
 * Layout:
 *   A floating white rounded pill sits above the safe-area bottom inset.
 *   Each tab is a TouchableOpacity.
 *   Active tab: navy filled pill with white icon + label side by side.
 *   Inactive tab: ghost icon in grey, no label.
 */
const CustomTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useContext(AuthContext);

  // Tab config — icon names and labels per route, adapts to user type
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
      badge:      3,   // Replace with real unread count from API/context
    },
    Profile: {
      icon:       'account-outline',
      iconActive: 'account',
      label:      'Profile',
    },
  };

  return (
    // Outer container: sits above the home bar with safe-area bottom padding
    <View style={[styles.tabBarOuter, { paddingBottom: insets.bottom + 8 }]}>

      {/* Floating pill container */}
      <View style={styles.tabBarInner}>

        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config    = TAB_CONFIG[route.name] || {};

          // Icon name switches between filled (active) and outline (inactive)
          const iconName = isFocused ? config.iconActive : config.icon;

          const onPress = () => {
            const event = navigation.emit({
              type:   'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            // Only navigate if not already on this tab and not prevented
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
                // ── Active tab: navy pill with icon + label ──────────────
                <View style={styles.activePill}>
                  <MaterialCommunityIcons
                    name={iconName}
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.activeLabel}>{config.label}</Text>
                </View>
              ) : (
                // ── Inactive tab: icon only ──────────────────────────────
                <View style={styles.inactiveTab}>
                  <MaterialCommunityIcons
                    name={iconName}
                    size={22}
                    color="#94A3B8"
                  />
                  {/* Notification badge — only shown when badge count > 0 AND not focused */}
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
  return (
    <Tab.Navigator
      // Replaces the default tab bar with our custom floating pill bar
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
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

  // ── Outer wrapper ─────────────────────────────────────────────────────────
  // Transparent background so the page content shows underneath
  // paddingBottom is set dynamically using safe area insets (applied inline)
  tabBarOuter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 24,
  },

  // ── Floating pill container ────────────────────────────────────────────────
  // White card with strong rounded corners and a navy-tinted shadow
  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingVertical: 10,
    paddingHorizontal: 16,
    width: '100%',
    // Shadow — gives the bar the "floating above content" effect
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 16,
  },

  // ── Each tab touchable ─────────────────────────────────────────────────────
  // flex: 1 distributes tabs evenly across the bar width
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Active tab pill ────────────────────────────────────────────────────────
  // Navy filled pill that expands to show icon + label horizontally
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
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // ── Inactive tab ──────────────────────────────────────────────────────────
  // Just the icon, centred, with optional badge
  inactiveTab: {
    position: 'relative',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Notification badge ────────────────────────────────────────────────────
  // Small red circle positioned at the top-right of the icon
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
    // White border so the badge looks lifted off the icon
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});