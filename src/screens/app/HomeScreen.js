/**
 * HomeScreen.js
 *
 * Redesigned with the same "Premium Service Card" aesthetic as the rest of the app:
 * — Deep navy (#1A3C6E) hero header
 * — Soft off-white (#F4F6FB) page background
 * — Gold (#F5A623) accent for highlights and stats
 * — White elevated cards with brand-coloured shadows
 * — Smooth fade+slide entrance animation
 *
 * ALL original logic is preserved:
 *  fetchCategories, onRefresh, getCategoryIcon, navigation calls, AuthContext
 */

import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  RefreshControl,
  Animated,       // Entrance animation
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  Searchbar,
  ActivityIndicator,
  Surface,
  Avatar,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AuthContext } from '../../context/AuthContext';
import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  // ── Context ──────────────────────────────────────────────────────────────
  const { user } = useContext(AuthContext);

  // ── State ─────────────────────────────────────────────────────────────────
  const [categories,   setCategories]   = useState([]);
  const [searchQuery,  setSearchQuery]  = useState('');
  const [loading,      setLoading]      = useState(false);
  const [refreshing,   setRefreshing]   = useState(false);

  // ── Entrance animation ────────────────────────────────────────────────────
  // Fade + upward slide so the screen feels alive when it mounts
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  useEffect(() => {
    // Only customers need the category list; providers see a dashboard
    if (user?.user_type === 'CUSTOMER') {
      fetchCategories();
    } else {
      // Providers still get the entrance animation
      triggerEntrance();
    }
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  // Runs the parallel fade + slide animation
  const triggerEntrance = () => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start();
  };

  // ── Data Fetching ─────────────────────────────────────────────────────────
  // GET /api/services/categories/ — unchanged from original
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/services/categories/');
      setCategories(response.data);
      triggerEntrance(); // Animate in once data is ready
    } catch (error) {
      console.log('Failed to load categories');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Pull-to-refresh handler — sets refreshing flag then re-fetches
  const onRefresh = () => {
    setRefreshing(true);
    fetchCategories();
  };

  // ── Category Icon Helper ──────────────────────────────────────────────────
  // Maps category name keywords to MaterialCommunityIcons icon names
  const getCategoryIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes('clean'))                      return 'broom';
    if (n.includes('repair') || n.includes('fix')) return 'tools';
    if (n.includes('paint'))                      return 'format-paint';
    if (n.includes('move') || n.includes('transport')) return 'truck-delivery';
    if (n.includes('garden'))                     return 'flower';
    if (n.includes('plumb'))                      return 'pipe-wrench';
    return 'briefcase-outline'; // Generic fallback
  };

  // ── Filtered categories ───────────────────────────────────────────────────
  // Recomputed on every render — filters by current search query
  const filteredCategories = Array.isArray(categories)
    ? categories.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  // ══════════════════════════════════════════════════════════════════════════
  // ── SUB-COMPONENTS
  // ══════════════════════════════════════════════════════════════════════════

  // ── Header ────────────────────────────────────────────────────────────────
  // Sits inside the navy hero banner; shows greeting + avatar
  const Header = () => (
    <View style={styles.headerContainer}>
      <View>
        {/* Time-aware greeting + username from AuthContext */}
        <Text style={styles.greeting}>
          Hello, {user?.username || 'Guest'} 👋
        </Text>
        <Text style={styles.subGreeting}>
          {user?.user_type === 'CUSTOMER'
            ? 'What service do you need today?'
            : 'Manage your business'}
        </Text>
      </View>

      {/* Avatar taps to Profile tab */}
      <TouchableOpacity
        onPress={() => navigation.navigate('Profile')}
        activeOpacity={0.8}
        style={styles.avatarBtn}
      >
        <Avatar.Text
          size={44}
          label={user?.username?.substring(0, 2).toUpperCase() || 'US'}
          style={styles.avatarStyle}
          color="#1A3C6E"
          labelStyle={{ fontWeight: '800' }}
        />
        {/* Online indicator dot */}
        <View style={styles.onlineDot} />
      </TouchableOpacity>
    </View>
  );

  // ── Customer View ─────────────────────────────────────────────────────────
  // Shows searchbar + 2-column category grid
  const CustomerView = () => {

    // Each category card in the 2-column grid
    const renderCategory = ({ item }) => (
      <TouchableOpacity
        style={styles.categoryCardWrapper}
        onPress={() => navigation.navigate('CategoryListing', {
          categoryId:   item.id,
          categoryName: item.name,
        })}
        activeOpacity={0.85}
      >
        <Surface style={styles.categoryCard}>
          {/* Coloured icon circle */}
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name={getCategoryIcon(item.name)}
              size={28}
              color="#1A3C6E"
            />
          </View>
          {/* Category name — truncates at 2 lines */}
          <Text style={styles.categoryText} numberOfLines={2}>
            {item.name}
          </Text>
          {/* Small arrow hint so card feels tappable */}
          <MaterialCommunityIcons name="arrow-right" size={14} color="#B0C4DE" style={{ marginTop: 4 }} />
        </Surface>
      </TouchableOpacity>
    );

    return (
      <View style={styles.contentContainer}>

        {/* ── Search bar ──────────────────────────────────────────────── */}
        {/*
          Overlaps the navy header slightly (negative marginTop on contentContainer)
          to give a "floating above the header" depth effect
        */}
        <View style={styles.searchContainer}>
          <Searchbar
            placeholder="Search for a service..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchBar}
            inputStyle={styles.searchInput}
            iconColor="#1A3C6E"
            placeholderTextColor="#AAB4C8"
          />
        </View>

        {/* ── Section header ───────────────────────────────────────────── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Explore Categories</Text>
          {/* Result count badge — only shown when searching */}
          {searchQuery.length > 0 && (
            <View style={styles.resultBadge}>
              <Text style={styles.resultBadgeText}>{filteredCategories.length} found</Text>
            </View>
          )}
        </View>

        {/* ── Category grid ────────────────────────────────────────────── */}
        {loading && !refreshing ? (
          <ActivityIndicator size="large" color="#1A3C6E" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={filteredCategories}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderCategory}
            numColumns={2}              // 2-column grid
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.grid}
            columnWrapperStyle={styles.gridRow}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#1A3C6E']}   // Android spinner colour
                tintColor="#1A3C6E"    // iOS spinner colour
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name="magnify-close" size={44} color="#CCC" />
                <Text style={styles.emptyText}>No categories found.</Text>
              </View>
            }
          />
        )}
      </View>
    );
  };

  // ── Provider View ─────────────────────────────────────────────────────────
  // Shows stats row + quick action cards
  const ProviderView = () => (
    <View style={styles.contentContainer}>

      {/* ── Stats row ──────────────────────────────────────────────────── */}
      {/*
        Two stat cards side-by-side.
        Mock data (12 gigs, 4.8 rating) — replace with real API data as needed.
      */}
      <View style={styles.statsRow}>

        {/* Active Gigs stat */}
        <Surface style={styles.statCard}>
          <View style={[styles.statIconBox, { backgroundColor: '#EBF0FA' }]}>
            <MaterialCommunityIcons name="briefcase-check-outline" size={22} color="#1A3C6E" />
          </View>
          <Text style={styles.statNumber}>12</Text>
          <Text style={styles.statLabel}>Active Gigs</Text>
        </Surface>

        {/* Rating stat — gold accent to match star colour */}
        <Surface style={styles.statCard}>
          <View style={[styles.statIconBox, { backgroundColor: '#FFF8EC' }]}>
            <MaterialCommunityIcons name="star" size={22} color="#F5A623" />
          </View>
          <Text style={[styles.statNumber, { color: '#F5A623' }]}>4.8</Text>
          <Text style={styles.statLabel}>Rating</Text>
        </Surface>

        {/* Earnings stat */}
        <Surface style={styles.statCard}>
          <View style={[styles.statIconBox, { backgroundColor: '#E8F5E9' }]}>
            <MaterialCommunityIcons name="cash" size={22} color="#2e7d32" />
          </View>
          <Text style={[styles.statNumber, { color: '#2e7d32' }]}>KES 0</Text>
          <Text style={styles.statLabel}>Earnings</Text>
        </Surface>

      </View>

      {/* ── Quick actions section header ──────────────────────────────── */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>

      {/* ── Action: Create Gig ────────────────────────────────────────── */}
      {/* Navigates to CreateGig screen */}
      <ActionCard
        iconName="plus-circle-outline"
        iconBg="#EBF0FA"
        iconColor="#1A3C6E"
        title="Create New Gig"
        subtitle="Offer a new service to customers"
        onPress={() => navigation.navigate('CreateGig')}
      />

      {/* ── Action: Incoming Requests ─────────────────────────────────── */}
      {/* Navigates to Jobs tab; shows a red badge with pending count */}
      <ActionCard
        iconName="inbox-arrow-down-outline"
        iconBg="#FFF4E6"
        iconColor="#FF9900"
        title="Incoming Requests"
        subtitle="Check new job opportunities"
        onPress={() => navigation.navigate('Jobs')}
        badgeCount={3}  // Replace with real unread count from API
      />

      {/* ── Action: Performance ───────────────────────────────────────── */}
      {/* Placeholder — no navigation yet */}
      <ActionCard
        iconName="chart-line"
        iconBg="#E8F5E9"
        iconColor="#2e7d32"
        title="Performance"
        subtitle="View your earnings and stats"
      />

    </View>
  );

  // ══════════════════════════════════════════════════════════════════════════
  // ── MAIN RENDER
  // ══════════════════════════════════════════════════════════════════════════
  return (
    // SafeAreaView from react-native-safe-area-context — notch-aware
    // Navy background colour fills the status bar region on tall phones
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3C6E" />

      {/* Navy hero banner behind the header text */}
      <View style={styles.heroBanner}>
        {/* Decorative background circles */}
        <View style={styles.heroCircle1} />
        <View style={styles.heroCircle2} />
        <Header />
      </View>

      {/* White rounded content panel — overlaps the banner slightly */}
      <Animated.View
        style={[
          styles.mainWrapper,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        {user?.user_type === 'CUSTOMER' ? <CustomerView /> : <ProviderView />}
      </Animated.View>

    </SafeAreaView>
  );
};

// ══════════════════════════════════════════════════════════════════════════
// ── Reusable ActionCard component (Provider quick actions)
// ══════════════════════════════════════════════════════════════════════════
/**
 * ActionCard — a tappable row card used in the Provider quick actions list.
 *
 * Props:
 *  iconName   — MaterialCommunityIcons name
 *  iconBg     — background colour for the icon box
 *  iconColor  — icon tint colour
 *  title      — bold action title
 *  subtitle   — smaller description text
 *  onPress    — optional press handler
 *  badgeCount — optional red notification badge number
 */
const ActionCard = ({ iconName, iconBg, iconColor, title, subtitle, onPress, badgeCount }) => (
  <TouchableOpacity
    style={styles.actionCard}
    onPress={onPress}
    activeOpacity={onPress ? 0.85 : 1} // Non-tappable cards don't animate
    disabled={!onPress}
  >
    {/* Left coloured icon box */}
    <View style={[styles.actionIconBox, { backgroundColor: iconBg }]}>
      <MaterialCommunityIcons name={iconName} size={24} color={iconColor} />
    </View>

    {/* Centre text */}
    <View style={styles.actionContent}>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSub}>{subtitle}</Text>
    </View>

    {/* Right side: badge OR chevron */}
    {badgeCount ? (
      <View style={styles.notifBadge}>
        <Text style={styles.notifBadgeText}>{badgeCount}</Text>
      </View>
    ) : (
      <MaterialCommunityIcons name="chevron-right" size={22} color="#D0D8E8" />
    )}
  </TouchableOpacity>
);

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  // ── Root ────────────────────────────────────────────────────────────────────

  container: {
    flex: 1,
    // Navy fills the safe-area top region so notch area matches the hero banner
    backgroundColor: '#1A3C6E',
  },

  // ── Hero Banner ─────────────────────────────────────────────────────────────

  heroBanner: {
    backgroundColor: '#1A3C6E',
    paddingBottom: 28,     // Extra bottom so content panel overlaps it
    overflow: 'hidden',    // Clips decorative circles
  },
  // Purely decorative depth circles inside the navy banner
  heroCircle1: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -80,
    right: -50,
  },
  heroCircle2: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -30,
    left: 30,
  },

  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
    zIndex: 10,   // Above decorative circles
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  subGreeting: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 3,
  },
  avatarBtn: {
    position: 'relative',
  },
  avatarStyle: {
    backgroundColor: '#FFFFFF', // White avatar on navy background
  },
  onlineDot: {
    // Small green dot in the bottom-right corner of the avatar
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: '#1A3C6E',
  },

  // ── Main content panel ───────────────────────────────────────────────────────

  mainWrapper: {
    flex: 1,
    backgroundColor: '#F4F6FB',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    // Negative marginTop pulls the panel up to overlap the navy banner
    marginTop: -16,
  },
  contentContainer: {
    flex: 1,
    padding: 20,
    paddingTop: 24,
  },

  // ── Search bar ───────────────────────────────────────────────────────────────

  searchContainer: {
    marginBottom: 22,
  },
  searchBar: {
    elevation: 4,
    borderRadius: 14,
    backgroundColor: '#FFF',
    height: 52,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  searchInput: {
    minHeight: 52,
    fontSize: 14,
    color: '#1A1A2E',
  },

  // ── Section header row ───────────────────────────────────────────────────────

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: 0.2,
    marginBottom: 16,
  },
  resultBadge: {
    backgroundColor: '#EBF0FA',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  resultBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1A3C6E',
  },

  // ── Category grid ────────────────────────────────────────────────────────────

  grid: {
    paddingBottom: 24,
  },
  gridRow: {
    justifyContent: 'space-between', // Even spacing between columns
  },
  categoryCardWrapper: {
    // Each card takes just under half the screen width with a small gap
    width: (width - 52) / 2,
    marginBottom: 14,
  },
  categoryCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    height: 138,
    elevation: 3,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EBF0FA',  // Light navy tint for icon background
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    lineHeight: 18,
  },

  // ── Empty state ──────────────────────────────────────────────────────────────

  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: {
    textAlign: 'center',
    color: '#AAA',
    fontSize: 14,
  },

  // ── Provider stats row ───────────────────────────────────────────────────────

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 26,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A3C6E',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: '#888',
    fontWeight: '500',
    textAlign: 'center',
  },

  // ── Action cards (Provider) ──────────────────────────────────────────────────

  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 14,
    borderRadius: 18,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  actionIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 2,
  },
  actionSub: {
    fontSize: 12,
    color: '#888',
    lineHeight: 17,
  },
  notifBadge: {
    // Red notification count badge on the right side of Incoming Requests card
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  notifBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
  },
});

export default HomeScreen;