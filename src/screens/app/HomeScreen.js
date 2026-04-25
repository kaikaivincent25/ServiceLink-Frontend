import React, { useContext, useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  RefreshControl,
  Animated,
  ScrollView,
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

// ── Design Tokens ─────────────────────────────────────────────────────────────
const T = {
  ink:        '#0F1923',
  inkMid:     '#2C3E50',
  inkLight:   '#5D7184',
  cream:      '#FAF8F5',
  creamDark:  '#F0EDE8',
  gold:       '#C9922A',
  goldLight:  '#FDF3E3',
  goldMid:    '#F0C97A',
  teal:       '#0D7377',
  tealLight:  '#E0F4F5',
  amber:      '#F4A24A',
  amberLight: '#FEF3E2',
  blue:       '#2B5BE5',
  blueLight:  '#EAF0FF',
  red:        '#D64045',
  redLight:   '#FDECEA',
  white:      '#FFFFFF',
  border:     '#E8E2D9',
  shadow:     '#0F1923',
};

// ── Staggered entrance helper ─────────────────────────────────────────────────
const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 430, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 430, delay, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
};

// ── Compact stat tile (Provider) ──────────────────────────────────────────────
const StatTile = ({ number, label, icon, color, bg, loading }) => (
  <View style={[styles.statTile, { backgroundColor: bg }]}>
    <View style={[styles.statIconRing, { borderColor: color + '44' }]}>
      <MaterialCommunityIcons name={icon} size={18} color={color} />
    </View>
    {loading
      ? <ActivityIndicator size="small" color={color} style={{ marginVertical: 3 }} />
      : <Text style={[styles.statNumber, { color }]}>{number}</Text>
    }
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

// ── Provider action card ──────────────────────────────────────────────────────
const ActionCard = ({ iconName, iconBg, iconColor, title, subtitle, onPress, badgeCount }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const onIn  = () => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start();
  const onOut = () => Animated.spring(scale, { toValue: 1,    useNativeDriver: true, speed: 50 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={styles.actionCard}
        onPress={onPress}
        onPressIn={onIn}
        onPressOut={onOut}
        activeOpacity={1}
        disabled={!onPress}
      >
        <View style={[styles.actionIconBox, { backgroundColor: iconBg }]}>
          <MaterialCommunityIcons name={iconName} size={22} color={iconColor} />
        </View>
        <View style={styles.actionContent}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.actionSub}>{subtitle}</Text>
        </View>
        {badgeCount ? (
          <View style={styles.notifBadge}>
            <Text style={styles.notifBadgeText}>{badgeCount}</Text>
          </View>
        ) : (
          <View style={styles.chevronBox}>
            <MaterialCommunityIcons name="chevron-right" size={16} color={T.inkLight} />
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

// ═════════════════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ═════════════════════════════════════════════════════════════════════════════
const HomeScreen = ({ navigation }) => {
  const { user } = useContext(AuthContext);

  // ── State — ALL UNCHANGED ─────────────────────────────────────────────────
  const [categories,  setCategories]  = useState([]);
  const [jobs,        setJobs]        = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading,     setLoading]     = useState(false);
  const [refreshing,  setRefreshing]  = useState(false);

  // ── Animations ────────────────────────────────────────────────────────────
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  // ── Lifecycle — UNCHANGED ─────────────────────────────────────────────────
  useEffect(() => {
    if (user?.user_type === 'CUSTOMER') {
      fetchCategories();
    } else {
      fetchJobs();
    }
  }, []);

  // ── Helpers — UNCHANGED ───────────────────────────────────────────────────
  const triggerEntrance = () => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start();
  };

  // ── Data fetching — UNCHANGED ─────────────────────────────────────────────
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/services/categories/');
      setCategories(response.data);
      triggerEntrance();
    } catch (error) {
      console.log('Failed to load categories');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/bookings/jobs/');
      setJobs(response.data);
      triggerEntrance();
    } catch (error) {
      console.log('Failed to load provider jobs', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    if (user?.user_type === 'CUSTOMER') {
      fetchCategories();
    } else {
      fetchJobs();
    }
  };

  // ── Stats — UNCHANGED ─────────────────────────────────────────────────────
  const providerStats = useMemo(() => ({
    requested: jobs.filter(j => j.status === 'REQUESTED').length,
    active:    jobs.filter(j => j.status === 'ACCEPTED').length,
    completed: jobs.filter(j => j.status === 'COMPLETED').length,
  }), [jobs]);

  // ── Category icon — UNCHANGED ─────────────────────────────────────────────
  const getCategoryIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes('clean'))                           return 'broom';
    if (n.includes('repair') || n.includes('fix'))     return 'tools';
    if (n.includes('paint'))                           return 'format-paint';
    if (n.includes('move') || n.includes('transport')) return 'truck-delivery';
    if (n.includes('garden'))                          return 'flower';
    if (n.includes('plumb'))                           return 'pipe-wrench';
    return 'briefcase-outline';
  };

  // ── Filtered categories — UNCHANGED ───────────────────────────────────────
  const filteredCategories = Array.isArray(categories)
    ? categories.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  // ─────────────────────────────────────────────────────────────────────────
  // SHARED HEADER
  // ─────────────────────────────────────────────────────────────────────────
  const Header = () => (
    <View style={styles.headerContainer}>
      <View style={{ flex: 1 }}>
        <Text style={styles.eyebrow}>
          {user?.user_type === 'CUSTOMER' ? 'DISCOVER SERVICES' : 'YOUR DASHBOARD'}
        </Text>
        <Text style={styles.greeting}>
          Hello, {user?.username || 'Guest'} 👋
        </Text>
        <Text style={styles.subGreeting}>
          {user?.user_type === 'CUSTOMER'
            ? 'What do you need done today?'
            : "Here's what's happening"}
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => navigation.navigate('Profile')}
        activeOpacity={0.8}
        style={styles.avatarBtn}
      >
        <Avatar.Text
          size={46}
          label={user?.username?.substring(0, 2).toUpperCase() || 'US'}
          style={styles.avatarStyle}
          color={T.ink}
          labelStyle={{ fontWeight: '900', fontSize: 16 }}
        />
        <View style={styles.onlineDot} />
      </TouchableOpacity>
    </View>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // CUSTOMER VIEW
  // ─────────────────────────────────────────────────────────────────────────
  const CustomerView = () => {
    const renderCategory = ({ item, index }) => (
      <FadeSlideIn delay={100 + index * 50} style={{ width: (width - 52) / 2, marginBottom: 14 }}>
        <TouchableOpacity
          onPress={() => navigation.navigate('CategoryListing', {
            categoryId: item.id, categoryName: item.name,
          })}
          activeOpacity={0.88}
        >
          <Surface style={styles.categoryCard}>
            <View style={styles.categoryIconWrap}>
              <MaterialCommunityIcons name={getCategoryIcon(item.name)} size={26} color={T.ink} />
            </View>
            <Text style={styles.categoryText} numberOfLines={2}>{item.name}</Text>
            <View style={styles.categoryArrow}>
              <MaterialCommunityIcons name="arrow-top-right" size={12} color={T.gold} />
            </View>
          </Surface>
        </TouchableOpacity>
      </FadeSlideIn>
    );

    return (
      <View style={styles.contentContainer}>
        <FadeSlideIn delay={60}>
          <View style={styles.searchContainer}>
            <MaterialCommunityIcons name="magnify" size={18} color={T.inkLight} style={styles.searchIcon} />
            <Searchbar
              placeholder="Search for a service…"
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchBar}
              inputStyle={styles.searchInput}
              iconColor="transparent"
              placeholderTextColor="#AAB4C8"
            />
          </View>
        </FadeSlideIn>

        <FadeSlideIn delay={100}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Explore Categories</Text>
            {searchQuery.length > 0 && (
              <View style={styles.resultBadge}>
                <Text style={styles.resultBadgeText}>{filteredCategories.length} found</Text>
              </View>
            )}
          </View>
        </FadeSlideIn>

        {loading && !refreshing ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={T.gold} />
            <Text style={styles.loaderText}>Loading…</Text>
          </View>
        ) : (
          <FlatList
            data={filteredCategories}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderCategory}
            numColumns={2}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.grid}
            columnWrapperStyle={styles.gridRow}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[T.gold]} tintColor={T.gold} />
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <View style={styles.emptyIconBox}>
                  <MaterialCommunityIcons name="magnify-close" size={32} color={T.gold} />
                </View>
                <Text style={styles.emptyTitle}>No categories found</Text>
                <Text style={styles.emptyText}>Try a different search term.</Text>
              </View>
            }
          />
        )}
      </View>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  // PROVIDER VIEW
  // ─────────────────────────────────────────────────────────────────────────
  const ProviderView = () => (
    <ScrollView
      contentContainerStyle={styles.providerContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[T.gold]} tintColor={T.gold} />
      }
    >
      {/* Stats row */}
      <FadeSlideIn delay={80}>
        <View style={styles.statsRow}>
          <StatTile number={providerStats.active}    label="Active"   icon="briefcase-check-outline" color={T.teal}  bg={T.tealLight}  loading={loading && !refreshing} />
          <StatTile number={providerStats.requested} label="Pending"  icon="clock-outline"           color={T.amber} bg={T.amberLight} loading={loading && !refreshing} />
          <StatTile number={providerStats.completed} label="Done"     icon="flag-checkered"          color={T.blue}  bg={T.blueLight}  loading={loading && !refreshing} />
        </View>
      </FadeSlideIn>

      {/* Rating banner — hardcoded until reviews API */}
      <FadeSlideIn delay={140}>
        <View style={styles.ratingBanner}>
          <View style={styles.ratingLeft}>
            <Text style={styles.ratingLabel}>PROVIDER RATING</Text>
            <View style={styles.ratingStars}>
              {[1,2,3,4,5].map(s => (
                <MaterialCommunityIcons key={s} name={s <= 4 ? 'star' : 'star-half-full'} size={16} color={T.gold} />
              ))}
            </View>
            <Text style={styles.ratingCaption}>Hardcoded · awaiting reviews API</Text>
          </View>
          <View style={styles.ratingScore}>
            <Text style={styles.ratingNumber}>4.8</Text>
            <Text style={styles.ratingOutOf}>/5</Text>
          </View>
        </View>
      </FadeSlideIn>

      {/* Quick actions */}
      <FadeSlideIn delay={180}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>
      </FadeSlideIn>

      <FadeSlideIn delay={220}>
        <ActionCard
          iconName="plus-circle-outline"
          iconBg={T.goldLight}
          iconColor={T.gold}
          title="Create New Gig"
          subtitle="Offer a new service to customers"
          onPress={() => navigation.navigate('CreateGig')}
        />
      </FadeSlideIn>

      <FadeSlideIn delay={270}>
        <ActionCard
          iconName="inbox-arrow-down-outline"
          iconBg={T.amberLight}
          iconColor={T.amber}
          title="Incoming Requests"
          subtitle="Check new job opportunities"
          onPress={() => navigation.navigate('Jobs')}
          badgeCount={providerStats.requested > 0 ? providerStats.requested : null}
        />
      </FadeSlideIn>

      <FadeSlideIn delay={320}>
        <ActionCard
          iconName="chart-line"
          iconBg={T.tealLight}
          iconColor={T.teal}
          title="Performance"
          subtitle="View your earnings and stats"
        />
      </FadeSlideIn>
    </ScrollView>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={T.ink} />

      {/* Dark ink hero banner */}
      <View style={styles.heroBanner}>
        <View style={styles.ring1} />
        <View style={styles.ring2} />
        <View style={styles.ring3} />
        <View style={styles.bannerAccentStripe} />
        <Header />
      </View>

      {/* Cream body panel */}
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

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  container: { flex: 1, backgroundColor: T.ink },

  // ── Hero banner ───────────────────────────────────────────────────────────
  heroBanner: {
    backgroundColor: T.ink,
    paddingBottom: 34,
    overflow: 'hidden',
  },
  ring1: {
    position: 'absolute', width: 240, height: 240, borderRadius: 120,
    borderWidth: 1, borderColor: 'rgba(201,146,42,0.10)', top: -90, right: -60,
  },
  ring2: {
    position: 'absolute', width: 140, height: 140, borderRadius: 70,
    borderWidth: 1, borderColor: 'rgba(201,146,42,0.07)', bottom: -40, left: 20,
  },
  ring3: {
    position: 'absolute', width: 80, height: 80, borderRadius: 40,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)', top: 10, left: width * 0.45,
  },
  bannerAccentStripe: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 2, backgroundColor: 'rgba(201,146,42,0.25)',
  },

  // Header
  headerContainer: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 22, paddingTop: 14, paddingBottom: 6, zIndex: 10,
  },
  eyebrow: {
    fontSize: 9, fontWeight: '800',
    color: '#F0C97A', letterSpacing: 3, marginBottom: 6,
  },
  greeting: {
    fontSize: 24, fontWeight: '900',
    color: T.white, letterSpacing: -0.4, marginBottom: 4,
  },
  subGreeting: { fontSize: 13, color: 'rgba(255,255,255,0.45)', letterSpacing: 0.1 },
  avatarBtn:   { position: 'relative', marginTop: 4 },
  avatarStyle: { backgroundColor: '#F0C97A' },
  onlineDot: {
    position: 'absolute', bottom: 1, right: 1,
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: '#4CAF50', borderWidth: 2, borderColor: T.ink,
  },

  // Main panel
  mainWrapper: {
    flex: 1,
    backgroundColor: T.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    marginTop: -18,
  },

  // Shared
  sectionHeaderRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: T.ink, letterSpacing: 0.1 },
  loaderWrap:   { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60, gap: 12 },
  loaderText:   { fontSize: 13, color: T.inkLight },

  // ── Customer ──────────────────────────────────────────────────────────────
  contentContainer: { flex: 1, padding: 20, paddingTop: 22 },
  searchContainer:  { marginBottom: 20, position: 'relative' },
  searchIcon: { position: 'absolute', left: 14, top: 16, zIndex: 10 },
  searchBar: {
    borderRadius: 16, backgroundColor: T.white,
    borderWidth: 1.5, borderColor: T.border,
    height: 52, elevation: 0, paddingLeft: 30,
  },
  searchInput: { fontSize: 14, color: T.ink, paddingLeft: 8 },
  resultBadge: {
    backgroundColor: T.goldLight, borderWidth: 1,
    borderColor: 'rgba(201,146,42,0.25)',
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20,
  },
  resultBadgeText: { fontSize: 11, fontWeight: '700', color: T.gold },

  grid:    { paddingBottom: 28 },
  gridRow: { justifyContent: 'space-between' },
  categoryCard: {
    padding: 14, borderRadius: 20, backgroundColor: T.white,
    alignItems: 'flex-start', height: 140,
    elevation: 2, shadowColor: T.shadow,
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8,
    borderWidth: 1, borderColor: T.border,
    borderLeftWidth: 3, borderLeftColor: T.gold,
    justifyContent: 'space-between',
  },
  categoryIconWrap: {
    width: 46, height: 46, borderRadius: 13,
    backgroundColor: T.creamDark,
    justifyContent: 'center', alignItems: 'center',
  },
  categoryText: { fontSize: 13, fontWeight: '700', color: T.ink, lineHeight: 18 },
  categoryArrow: {
    alignSelf: 'flex-end', width: 24, height: 24, borderRadius: 8,
    backgroundColor: T.goldLight, justifyContent: 'center', alignItems: 'center',
  },

  emptyState:   { alignItems: 'center', paddingTop: 50, gap: 10 },
  emptyIconBox: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: T.goldLight,
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: T.ink },
  emptyText:  { fontSize: 13, color: T.inkLight, textAlign: 'center' },

  // ── Provider ──────────────────────────────────────────────────────────────
  providerContainer: { flexGrow: 1, padding: 20, paddingTop: 22, paddingBottom: 48 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statTile: {
    flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 18, gap: 4,
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.04)',
    elevation: 1, shadowColor: T.shadow,
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6,
  },
  statIconRing: {
    width: 36, height: 36, borderRadius: 18, borderWidth: 1.5,
    justifyContent: 'center', alignItems: 'center', marginBottom: 2,
  },
  statNumber: { fontSize: 20, fontWeight: '900', letterSpacing: -0.3 },
  statLabel:  { fontSize: 10, fontWeight: '600', color: T.inkLight, textTransform: 'uppercase', letterSpacing: 0.5 },

  ratingBanner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: T.white, borderRadius: 18,
    padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: T.border,
    borderLeftWidth: 3, borderLeftColor: T.gold,
    elevation: 1, shadowColor: T.shadow,
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6,
  },
  ratingLeft:    { flex: 1, gap: 4 },
  ratingLabel:   { fontSize: 10, fontWeight: '800', color: T.inkLight, letterSpacing: 1.5 },
  ratingStars:   { flexDirection: 'row', gap: 2 },
  ratingCaption: { fontSize: 10, color: T.inkLight, fontStyle: 'italic' },
  ratingScore:   { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  ratingNumber:  { fontSize: 36, fontWeight: '900', color: T.ink, letterSpacing: -1 },
  ratingOutOf:   { fontSize: 14, fontWeight: '700', color: T.inkLight },

  actionCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: T.white, padding: 14, borderRadius: 18, marginBottom: 12,
    borderWidth: 1, borderColor: T.border,
    elevation: 1, shadowColor: T.shadow,
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6,
  },
  actionIconBox: {
    width: 48, height: 48, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  actionContent: { flex: 1 },
  actionTitle:   { fontSize: 14, fontWeight: '800', color: T.ink, marginBottom: 2, letterSpacing: 0.1 },
  actionSub:     { fontSize: 12, color: T.inkLight, lineHeight: 17 },
  chevronBox: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: T.creamDark,
    justifyContent: 'center', alignItems: 'center',
  },
  notifBadge: {
    backgroundColor: T.red, borderRadius: 10,
    minWidth: 24, height: 24,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 7,
  },
  notifBadgeText: { color: T.white, fontSize: 11, fontWeight: '900' },
});

export default HomeScreen;