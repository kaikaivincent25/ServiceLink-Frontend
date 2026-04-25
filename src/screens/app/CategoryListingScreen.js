import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';

import {
  Text,
  Searchbar,
  ActivityIndicator,
  useTheme,
} from 'react-native-paper';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

// ── Design Tokens ─────────────────────────────────────────────────────────────
const T = {
  // Deep ink + warm cream palette — refined, editorial feel
  ink:        '#0F1923',
  inkMid:     '#2C3E50',
  inkLight:   '#5D7184',
  cream:      '#FAF8F5',
  creamDark:  '#F0EDE8',
  gold:       '#C9922A',
  goldLight:  '#FDF3E3',
  goldMid:    '#F0C97A',
  white:      '#FFFFFF',
  border:     '#E8E2D9',
  borderDark: '#D0C9BC',
  teal:       '#0D7377',
  tealLight:  '#E0F4F5',
  shadow:     '#0F1923',
};

// ── Staggered entrance animation helper ──────────────────────────────────────
const FadeSlideIn = ({ children, delay = 0 }) => {
  const opacity   = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 420, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 420, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
};

// ── Initials helper ───────────────────────────────────────────────────────────
const getInitials = (name) => (name ? name.substring(0, 2).toUpperCase() : '??');

// ── Avatar with ink/gold palette ─────────────────────────────────────────────
const ProviderAvatar = ({ name, size = 42 }) => {
  // Rotate through a few rich accent colors based on first char
  const COLORS = [T.ink, T.teal, '#6B4226', '#1B5E7B', '#5C3D6E'];
  const idx    = name ? name.charCodeAt(0) % COLORS.length : 0;

  return (
    <View style={[
      styles.avatarCircle,
      { width: size, height: size, borderRadius: size / 2, backgroundColor: COLORS[idx] },
    ]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.33 }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
};

// ── Service Card ──────────────────────────────────────────────────────────────
const ServiceCard = ({ item, navigation, index }) => {
  const pressAnim = useRef(new Animated.Value(1)).current;

  const onPressIn  = () => Animated.spring(pressAnim, { toValue: 0.975, useNativeDriver: true, speed: 40 }).start();
  const onPressOut = () => Animated.spring(pressAnim, { toValue: 1,     useNativeDriver: true, speed: 40 }).start();

  const isNegotiable = item.price_type === 'NEGOTIABLE';

  return (
    <FadeSlideIn delay={index * 60}>
      <Animated.View style={[styles.cardOuter, { transform: [{ scale: pressAnim }] }]}>

        {/* ── Top section: category tag + price ─────────────────────── */}
        <View style={styles.cardTopRow}>
          <View style={styles.catTag}>
            <MaterialCommunityIcons name="tag-outline" size={11} color={T.gold} />
            <Text style={styles.catTagText}>{item.category.name}</Text>
          </View>

          {isNegotiable ? (
            <View style={styles.negotiableBadge}>
              <Text style={styles.negotiableText}>Negotiable</Text>
            </View>
          ) : (
            <View style={styles.priceBadge}>
              <Text style={styles.priceLabel}>KES</Text>
              <Text style={styles.priceValue}>{Number(item.price).toLocaleString()}</Text>
            </View>
          )}
        </View>

        {/* ── Title ─────────────────────────────────────────────────── */}
        <Text style={styles.serviceTitle} numberOfLines={2}>
          {item.title}
        </Text>

        {/* ── Description ───────────────────────────────────────────── */}
        <Text style={styles.serviceDesc} numberOfLines={2}>
          {item.description || 'No description provided.'}
        </Text>

        {/* ── Divider ───────────────────────────────────────────────── */}
        <View style={styles.divider} />

        {/* ── Provider row ──────────────────────────────────────────── */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          onPress={() => navigation.navigate('ProviderProfile', { providerId: item.provider.id })}
          style={styles.providerRow}
        >
          <ProviderAvatar name={item.provider.username} />

          <View style={styles.providerMeta}>
            <Text style={styles.providerName} numberOfLines={1}>
              {item.provider.username}
            </Text>
            <View style={styles.profileLinkRow}>
              <Text style={styles.viewProfileText}>View profile</Text>
              <MaterialCommunityIcons name="arrow-right" size={11} color={T.gold} />
            </View>
          </View>

          <MaterialCommunityIcons name="chevron-right" size={20} color={T.borderDark} />
        </TouchableOpacity>

        {/* ── Book button ───────────────────────────────────────────── */}
        <TouchableOpacity
          style={styles.bookBtn}
          activeOpacity={0.88}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          onPress={() =>
            navigation.navigate('CreateBooking', {
              providerId: item.provider.id,
              serviceId:  item.id,
            })
          }
        >
          <MaterialCommunityIcons name="calendar-check-outline" size={16} color={T.white} />
          <Text style={styles.bookBtnText}>Book Service</Text>
        </TouchableOpacity>

      </Animated.View>
    </FadeSlideIn>
  );
};

// ═════════════════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ═════════════════════════════════════════════════════════════════════════════
const CategoryListingsScreen = ({ route, navigation }) => {
  const { categoryId, categoryName } = route.params;

  const [services,     setServices]     = useState([]);
  const [searchQuery,  setSearchQuery]  = useState('');
  const [loading,      setLoading]      = useState(false);

  // ── Header entrance ───────────────────────────────────────────────────────
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerSlide   = useRef(new Animated.Value(-12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(headerSlide,   { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  // ────────────────────────────────────────────────────────────────────────
  // LOGIC — UNCHANGED
  // ────────────────────────────────────────────────────────────────────────
  const fetchServices = async () => {
    const catId = Number(categoryId);
    if (![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(catId)) {
      setServices([]);
      return;
    }
    try {
      setLoading(true);
      const response = await apiClient.get(`/api/services/listings/?category=${catId}`);
      setServices(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchServices(); }, []);

  const filteredServices = Array.isArray(services)
    ? services.filter(service =>
        service.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];
  // ────────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="light-content" backgroundColor={T.ink} />

        {/* ── Header banner ──────────────────────────────────────────────── */}
        <View style={styles.banner}>
          {/* Decorative accent lines */}
          <View style={styles.accentLine1} />
          <View style={styles.accentLine2} />

          {/* Back button */}
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="arrow-left" size={20} color={T.white} />
          </TouchableOpacity>

          {/* Title block */}
          <Animated.View style={[
            styles.bannerTitles,
            { opacity: headerOpacity, transform: [{ translateY: headerSlide }] },
          ]}>
            <Text style={styles.bannerEyebrow}>CATEGORY</Text>
            <Text style={styles.bannerTitle} numberOfLines={2}>{categoryName}</Text>
            <Text style={styles.bannerSub}>Compare providers and book instantly</Text>
          </Animated.View>

          {/* Result count pill (shown after load) */}
          {!loading && (
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>
                {filteredServices.length} {filteredServices.length === 1 ? 'listing' : 'listings'}
              </Text>
            </View>
          )}
        </View>

        {/* ── White rounded body ─────────────────────────────────────────── */}
        <View style={styles.body}>

          {/* Search bar */}
          <View style={styles.searchWrapper}>
            <MaterialCommunityIcons
              name="magnify"
              size={18}
              color={T.inkLight}
              style={styles.searchIcon}
            />
            <Searchbar
              placeholder="Search services…"
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchBar}
              inputStyle={styles.searchInput}
              elevation={0}
              iconColor="transparent"   // We use our own icon
              placeholderTextColor={T.inkLight}
            />
          </View>

          {/* Content */}
          {loading ? (
            <View style={styles.loaderWrap}>
              <View style={styles.loaderCard}>
                <ActivityIndicator size="large" color={T.gold} />
                <Text style={styles.loaderText}>Finding listings…</Text>
              </View>
            </View>
          ) : (
            <FlatList
              data={filteredServices}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item, index }) => (
                <ServiceCard item={item} navigation={navigation} index={index} />
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <View style={styles.emptyIconBox}>
                    <MaterialCommunityIcons name="clipboard-text-off-outline" size={36} color={T.gold} />
                  </View>
                  <Text style={styles.emptyTitle}>No services found</Text>
                  <Text style={styles.emptySub}>
                    {searchQuery
                      ? `No results for "${searchQuery}"`
                      : 'No listings available in this category yet.'}
                  </Text>
                </View>
              }
            />
          )}
        </View>

      </SafeAreaView>
    </SafeAreaProvider>
  );
};

export default CategoryListingsScreen;

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  safe: { flex: 1, backgroundColor: T.ink },

  // ── Banner ───────────────────────────────────────────────────────────────
  banner: {
    backgroundColor: T.ink,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 32,
    overflow: 'hidden',
  },
  // Subtle decorative lines — gives the dark header depth
  accentLine1: {
    position: 'absolute',
    width: 180, height: 180, borderRadius: 90,
    borderWidth: 1, borderColor: 'rgba(201,146,42,0.12)',
    top: -60, right: -40,
  },
  accentLine2: {
    position: 'absolute',
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 1, borderColor: 'rgba(201,146,42,0.08)',
    bottom: -20, left: 20,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.10)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 18,
  },
  bannerTitles: { marginBottom: 14 },
  bannerEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: T.goldMid,
    letterSpacing: 3,
    marginBottom: 6,
  },
  bannerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: T.white,
    letterSpacing: -0.5,
    lineHeight: 34,
    marginBottom: 6,
  },
  bannerSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.1,
  },
  countPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(201,146,42,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(201,146,42,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: T.goldMid,
    letterSpacing: 0.3,
  },

  // ── Body ─────────────────────────────────────────────────────────────────
  body: {
    flex: 1,
    backgroundColor: T.cream,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    marginTop: -16,
    overflow: 'hidden',
  },

  // ── Search ────────────────────────────────────────────────────────────────
  searchWrapper: {
    position: 'relative',
    marginHorizontal: 20,
    marginTop: 22,
    marginBottom: 18,
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    top: 15,
    zIndex: 10,
  },
  searchBar: {
    backgroundColor: T.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: T.border,
    paddingLeft: 30,
    height: 50,
    elevation: 0,
  },
  searchInput: {
    fontSize: 14,
    color: T.ink,
    paddingLeft: 8,
  },

  // ── List ──────────────────────────────────────────────────────────────────
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 48,
  },

  // ── Loader ───────────────────────────────────────────────────────────────
  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  loaderCard: {
    backgroundColor: T.white,
    borderRadius: 20,
    paddingVertical: 36,
    paddingHorizontal: 48,
    alignItems: 'center',
    gap: 14,
    elevation: 2,
    shadowColor: T.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  loaderText: { fontSize: 13, color: T.inkLight, fontWeight: '500' },

  // ── Empty ─────────────────────────────────────────────────────────────────
  emptyWrap: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIconBox: {
    width: 76, height: 76, borderRadius: 38,
    backgroundColor: T.goldLight,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: T.ink, textAlign: 'center' },
  emptySub:   { fontSize: 13, color: T.inkLight, textAlign: 'center', lineHeight: 19 },

  // ── Service Card ──────────────────────────────────────────────────────────
  cardOuter: {
    backgroundColor: T.white,
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    // Refined shadow
    elevation: 3,
    shadowColor: T.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 12,
    // Left gold accent border
    borderLeftWidth: 3,
    borderLeftColor: T.gold,
    padding: 18,
  },

  // Category tag + price row
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  catTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: T.goldLight,
    borderWidth: 1,
    borderColor: 'rgba(201,146,42,0.25)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 20,
  },
  catTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: T.gold,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  priceBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  priceLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: T.inkLight,
    letterSpacing: 0.5,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '900',
    color: T.ink,
    letterSpacing: -0.3,
  },
  negotiableBadge: {
    backgroundColor: T.tealLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(13,115,119,0.2)',
  },
  negotiableText: {
    fontSize: 11,
    fontWeight: '700',
    color: T.teal,
    letterSpacing: 0.2,
  },

  // Title + description
  serviceTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: T.ink,
    letterSpacing: -0.2,
    lineHeight: 23,
    marginBottom: 6,
  },
  serviceDesc: {
    fontSize: 13,
    color: T.inkLight,
    lineHeight: 19,
    marginBottom: 16,
  },

  divider: {
    height: 1,
    backgroundColor: T.border,
    marginBottom: 14,
  },

  // Provider row
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarCircle: {
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: T.white,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  providerMeta: { flex: 1 },
  providerName: {
    fontSize: 14,
    fontWeight: '700',
    color: T.ink,
    marginBottom: 2,
  },
  profileLinkRow: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
  },
  viewProfileText: {
    fontSize: 11,
    color: T.gold,
    fontWeight: '600',
  },

  // Book button
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: T.ink,
    borderRadius: 14,
    paddingVertical: 14,
    // Gold shimmer border
    borderWidth: 1,
    borderColor: 'rgba(201,146,42,0.3)',
  },
  bookBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: T.white,
    letterSpacing: 0.3,
  },
});