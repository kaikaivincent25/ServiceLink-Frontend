
import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Platform,
  Dimensions,
  Animated,      
} from 'react-native';
import {
  Text,
  Avatar,
  ActivityIndicator,
  Chip,
  Surface,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context'; 
import { MaterialCommunityIcons } from '@expo/vector-icons';
import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

const ProviderProfileScreen = ({ route, navigation }) => {
  
  const { providerId } = route.params;

  
  const [provider, setProvider] = useState(null);   
  const [services, setServices] = useState([]);     
  const [loading, setLoading] = useState(true);     

  
  
  const fadeAnim = useState(new Animated.Value(0))[0];

  // ─── Side Effects ────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchProviderData();
  }, []); // Runs once on mount

  // ─── Data Fetching ───────────────────────────────────────────────────────────
  // Fe
  
  const fetchProviderData = async () => {
    try {
      const [providerRes, servicesRes] = await Promise.all([
        apiClient.get(`/api/auth/providers/${providerId}/`),
        apiClient.get(`/api/services/?provider=${providerId}`),
      ]);

      setProvider(providerRes.data);
      // Handle both array response and paginated {results: []} response shapes
      setServices(
        Array.isArray(servicesRes.data)
          ? servicesRes.data
          : servicesRes.data.results || []
      );

      // Once data is ready, trigger the fade-in animation (duration: 500ms)
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true, // Offloads animation to native thread for 60fps
      }).start();

    } catch (error) {
      console.log('Failed to load provider profile', error);
    } finally {
      setLoading(false); // Always hide spinner whether success or error
    }
  };

  // ─── Loading State ───────────────────────────────────────────────────────────
  // Full-screen centered spinner shown while data is being fetched
  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#1A3C6E" />
        <Text style={styles.loaderText}>Loading Profile...</Text>
      </View>
    );
  }

  // ─── Error / Not Found State ─────────────────────────────────────────────────
  if (!provider) {
    return (
      <View style={styles.loaderContainer}>
        <MaterialCommunityIcons name="account-off-outline" size={48} color="#CCC" />
        <Text style={styles.loaderText}>Provider not found</Text>
      </View>
    );
  }

  // ─── Derived Values ──────────────────────────────────────────────────────────
  const profile = provider.profile || {};  // Guard: profile may be null/undefined
  // Build 2-letter initials from username for the Avatar fallback
  const initials = provider.username?.slice(0, 2).toUpperCase() || 'SP';
  // Full display name: prefer first+last, fall back to username
  const displayName =
    provider.first_name
      ? `${provider.first_name} ${provider.last_name || ''}`.trim()
      : provider.username;

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    // SafeAreaView ensures content doesn't bleed under the notch or status bar
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>

      {/* Dark status bar icons since the hero header is dark navy */}
      <StatusBar barStyle="light-content" backgroundColor="#1A3C6E" />

      {/* Animated.View wraps all content for the fade-in entrance effect */}
      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim }]}>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >

          {/* ── HERO HEADER ───────────────────────────────────────────────── */}
          {/* Deep navy banner that acts as the visual anchor of the screen */}
          <View style={styles.heroBanner}>

            {/* Back button — top-left, always accessible */}
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="arrow-left" size={22} color="#FFF" />
            </TouchableOpacity>

            {/* Decorative subtle circle shapes in the background for visual depth */}
            <View style={styles.heroCircle1} />
            <View style={styles.heroCircle2} />
          </View>

          {/* ── PROFILE CARD ─────────────────────────────────────────────── */}
          {/*
            This card overlaps the hero banner by using negative marginTop.
            The result is the popular "card emerging from header" layout pattern.
          */}
          <View style={styles.profileCardWrapper}>
            <Surface style={styles.profileCard}>

              {/* Avatar — shows profile image if available, else initials */}
              <View style={styles.avatarWrapper}>
                {profile.image ? (
                  <Avatar.Image size={90} source={{ uri: profile.image }} />
                ) : (
                  <Avatar.Text
                    size={90}
                    label={initials}
                    style={styles.avatarFallback}
                    labelStyle={styles.avatarLabel}
                  />
                )}

                {/* Verified badge — only shown if provider.is_verified is true */}
                {provider.is_verified && (
                  <View style={styles.verifiedBadge}>
                    <MaterialCommunityIcons name="check-decagram" size={18} color="#FFF" />
                  </View>
                )}
              </View>

              {/* Provider name */}
              <Text style={styles.providerName}>{displayName}</Text>

              {/* ── STATS ROW ──────────────────────────────────────────────── */}
              {/* Three evenly-spaced stat pills: Rating | Jobs | Availability */}
              <View style={styles.statsRow}>

                {/* Rating stat */}
                <View style={styles.statItem}>
                  <View style={styles.statIconRow}>
                    <MaterialCommunityIcons name="star" size={14} color="#F5A623" />
                    <Text style={styles.statValue}>4.8</Text>
                  </View>
                  <Text style={styles.statLabel}>Rating</Text>
                </View>

                {/* Vertical separator */}
                <View style={styles.statDivider} />

                {/* Jobs completed stat */}
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>24</Text>
                  <Text style={styles.statLabel}>Jobs Done</Text>
                </View>

                {/* Vertical separator */}
                <View style={styles.statDivider} />

                {/* Reviews stat */}
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>12</Text>
                  <Text style={styles.statLabel}>Reviews</Text>
                </View>

              </View>

              {/* ── CHIPS ROW ─────────────────────────────────────────────── */}
              {/* Location and availability info as pill chips */}
              <View style={styles.chipsRow}>
                <Chip
                  icon="map-marker-outline"
                  style={styles.chip}
                  textStyle={styles.chipText}
                >
                  {profile.location_name || 'Nairobi, KE'}
                </Chip>
                <Chip
                  icon="clock-outline"
                  style={styles.chip}
                  textStyle={styles.chipText}
                >
                  {profile.availability || 'Mon–Fri, 9am–5pm'}
                </Chip>
              </View>

            </Surface>
          </View>

          {/* ── ABOUT SECTION ─────────────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.bioText}>
              {profile.bio ||
                `Professional ${provider.user_type?.toLowerCase() || 'service provider'} dedicated to delivering high-quality results. Contact me for your next project.`}
            </Text>
          </View>

          {/* Subtle full-width section separator */}
          <Divider style={styles.divider} />

          {/* ── SERVICES SECTION ──────────────────────────────────────────── */}
          <View style={styles.section}>

            {/* Section header with service count badge */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Services</Text>
              {/* Count pill — only shown when there are services */}
              {services.length > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{services.length}</Text>
                </View>
              )}
            </View>

            {/* Empty state illustration */}
            {services.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name="toolbox-outline" size={44} color="#CCC" />
                <Text style={styles.emptyText}>No services listed yet.</Text>
              </View>
            ) : (
              // Map over services and render a card for each
              services.map((service) => (
                <Surface key={service.id} style={styles.serviceCard}>

                  {/* Left: coloured icon box */}
                  <View style={styles.serviceIconBox}>
                    <MaterialCommunityIcons name="tools" size={22} color="#1A3C6E" />
                  </View>

                  {/* Middle: title, description, price */}
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceTitle}>{service.title}</Text>
                    <Text style={styles.serviceDesc} numberOfLines={2}>
                      {service.description || 'No description available.'}
                    </Text>
                    {/* Price tag: shows fixed KES amount or rate type */}
                    <View style={styles.priceRow}>
                      <MaterialCommunityIcons name="tag-outline" size={13} color="#1A3C6E" />
                      <Text style={styles.priceText}>
                        {service.price_type === 'FIXED'
                          ? `KES ${service.price}`
                          : `${service.price_type} Rate`}
                      </Text>
                    </View>
                  </View>

                  {/* Right: Book arrow button — navigates to CreateBooking */}
                  <TouchableOpacity
                    style={styles.bookBtn}
                    activeOpacity={0.8}
                    onPress={() =>
                      navigation.navigate('CreateBooking', {
                        providerId: provider.id,
                        serviceId: service.id,
                      })
                    }
                  >
                    <MaterialCommunityIcons name="arrow-right" size={18} color="#FFF" />
                  </TouchableOpacity>

                </Surface>
              ))
            )}
          </View>

          {/* Extra bottom padding so the last card isn't hidden behind a sticky bar */}
          <View style={{ height: 40 }} />

        </ScrollView>

        {/* ── STICKY BOTTOM BAR ─────────────────────────────────────────── */}
        {/*
          Positioned absolutely so it floats above the scroll content.
          Contains a message button (secondary) and a hire button (primary CTA).
        */}
        <View style={styles.bottomBar}>

          {/* Message button — outlined secondary action */}
          <TouchableOpacity style={styles.messageBtn} activeOpacity={0.8}>
            <MaterialCommunityIcons name="message-outline" size={20} color="#1A3C6E" />
            <Text style={styles.messageBtnText}>Message</Text>
          </TouchableOpacity>

          {/* Hire Now button — primary CTA, navigates to first service booking */}
          <TouchableOpacity
            style={styles.hireBtn}
            activeOpacity={0.85}
            onPress={() => {
              if (services.length > 0) {
                navigation.navigate('CreateBooking', {
                  providerId: provider.id,
                  serviceId: services[0].id, // Default to first service
                });
              }
            }}
          >
            <Text style={styles.hireBtnText}>Hire Now</Text>
            <MaterialCommunityIcons name="arrow-right" size={18} color="#FFF" />
          </TouchableOpacity>

        </View>

      </Animated.View>
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  // ── Layout ──────────────────────────────────────────────────────────────────

  safeArea: {
    flex: 1,
    // Dark navy background matches the hero banner so the safe-area top area
    // (above the status bar) blends seamlessly on phones with notches
    backgroundColor: '#1A3C6E',
  },

  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F6FB',
    gap: 12,
  },
  loaderText: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
  },

  scrollContent: {
    // paddingBottom leaves room for the sticky bottom bar (height ~80)
    paddingBottom: 100,
    backgroundColor: '#F4F6FB', // Very light blue-grey page background
  },

  // ── Hero Banner ─────────────────────────────────────────────────────────────

  heroBanner: {
    height: 160,              // Tall enough to feel premium, short enough to not dominate
    backgroundColor: '#1A3C6E',
    overflow: 'hidden',       // Clips the decorative circles to the banner bounds
    justifyContent: 'flex-start',
    paddingTop: Platform.OS === 'ios' ? 0 : 8, // Android needs a tiny nudge
  },

  backButton: {
    // Pill-shaped semi-transparent back button sits in the top-left of the banner
    marginTop: 12,
    marginLeft: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.15)', // Frosted glass look
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10, // Above the decorative circles
  },

  // Decorative background circles — purely aesthetic depth elements
  heroCircle1: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -40,
    right: -30,
  },
  heroCircle2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.07)',
    bottom: 10,
    right: 80,
  },

  // ── Profile Card ─────────────────────────────────────────────────────────────

  profileCardWrapper: {
    // Negative marginTop pulls the card up to overlap the hero banner
    // Creates the "card emerging from the header" layered depth effect
    marginTop: -50,
    marginHorizontal: 16,
    zIndex: 20, // Sits above the hero banner visually
  },
  profileCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 8,             // Android shadow
    shadowColor: '#1A3C6E',   // Coloured shadow for brand feel
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },

  avatarWrapper: {
    marginBottom: 14,
    position: 'relative', // Needed for the absolute-positioned verified badge
  },
  avatarFallback: {
    backgroundColor: '#2D5FA6', // Slightly lighter navy for contrast on white card
  },
  avatarLabel: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFF',
  },
  verifiedBadge: {
    // Sits at the bottom-right corner of the avatar circle
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#1A3C6E',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFF',
    padding: 2,
  },

  providerName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: 0.3,
    marginBottom: 16,
    textAlign: 'center',
  },

  // ── Stats Row ────────────────────────────────────────────────────────────────

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    backgroundColor: '#F4F6FB', // Slight tint to differentiate from the white card
    borderRadius: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  statLabel: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
    fontWeight: '500',
  },
  statDivider: {
    // Thin vertical line between stat items
    width: 1,
    height: 32,
    backgroundColor: '#E0E4EF',
  },

  // ── Chips Row ────────────────────────────────────────────────────────────────

  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',  // Wraps to next line if chips are too wide
    justifyContent: 'center',
  },
  chip: {
    backgroundColor: '#EBF0FA',
    borderRadius: 20,
  },
  chipText: {
    fontSize: 11,
    color: '#1A3C6E',
    fontWeight: '600',
  },

  // ── Sections ─────────────────────────────────────────────────────────────────

  section: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 6,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: 0.2,
  },
  countBadge: {
    // Small pill showing the number of services
    backgroundColor: '#1A3C6E',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },

  bioText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
  },

  divider: {
    marginTop: 8,
    height: 6,
    backgroundColor: '#EEF1F8', // Very subtle, acts as visual breathing room
  },

  // ── Service Cards ────────────────────────────────────────────────────────────

  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#F9FAFE',
    borderRadius: 16,
    gap: 8,
  },
  emptyText: {
    color: '#AAA',
    fontSize: 14,
  },

  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  serviceIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#EBF0FA', // Light navy tint for the icon background
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceInfo: {
    flex: 1,
    paddingHorizontal: 12,
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 3,
  },
  serviceDesc: {
    fontSize: 12,
    color: '#888',
    lineHeight: 17,
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priceText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1A3C6E',
  },
  bookBtn: {
    // Small circular navy button on the right side of each service card
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1A3C6E',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Sticky Bottom Bar ─────────────────────────────────────────────────────────

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14, // Extra bottom padding for iPhone home bar
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#EEF1F8',
    elevation: 20,  // High elevation so it always floats above scroll content
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },

  messageBtn: {
    // Outlined secondary button — equal flex with hireBtn
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#1A3C6E',
    backgroundColor: '#FFF',
  },
  messageBtnText: {
    color: '#1A3C6E',
    fontSize: 14,
    fontWeight: '700',
  },

  hireBtn: {
    // Filled primary CTA button — slightly larger flex share for prominence
    flex: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#1A3C6E',
  },
  hireBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

});

export default ProviderProfileScreen;