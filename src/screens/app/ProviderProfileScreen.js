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
  RefreshControl,
} from 'react-native';
import {
  Text,
  Avatar,
  ActivityIndicator,
  Chip,
  Surface,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

// ── Palette ───────────────────────────────────────────────────────────────────
const C = {
  bg:         '#F7F4EF',
  card:       '#FFFFFF',
  teal:       '#0D7377',
  tealLight:  '#E0F4F5',
  tealDark:   '#085255',
  amber:      '#F4A24A',
  amberLight: '#FEF3E2',
  grey:       '#8A8E99',
  text:       '#1A1C22',
  textSub:    '#6B7280',
  border:     '#E8E4DC',
  green:      '#1D8A45',
  greenLight: '#E6F5EC',
  blue:       '#2B5BE5',
  red:        '#D64045',
  redLight:   '#FDECEA',
};

// ── Verification config — mirrors ProfileScreen's VERIF object ────────────────
const VERIF = {
  APPROVED: { label: 'Verified Provider',   icon: 'check-decagram',       bg: C.greenLight, color: C.green, border: '#A5D6A7' },
  PENDING:  { label: 'Verification Pending', icon: 'clock-outline',        bg: C.amberLight, color: C.amber, border: '#FFE082' },
  REJECTED: { label: 'Not Verified',         icon: 'alert-circle-outline', bg: C.redLight,   color: C.red,   border: '#EF9A9A' },
  NONE:     { label: 'Not Verified',         icon: 'shield-off-outline',   bg: '#F4F6FB',    color: C.grey,  border: C.border  },
};

// ── Shared Components ─────────────────────────────────────────────────────────
const InfoRow = ({ icon, label, value, valueColor }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>
      <MaterialCommunityIcons name={icon} size={17} color={C.teal} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, valueColor && { color: valueColor }]}>{value || '—'}</Text>
    </View>
  </View>
);

const SectionCard = ({ title, icon, children }) => (
  <View style={styles.sectionCard}>
    <View style={styles.sectionHeader}>
      <MaterialCommunityIcons name={icon} size={16} color={C.teal} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={styles.sectionDivider} />
    {children}
  </View>
);

const StatItem = ({ value, label, icon, color }) => (
  <View style={styles.statItem}>
    <View style={[styles.statIconWrap, { backgroundColor: color + '1A' }]}>
      <MaterialCommunityIcons name={icon} size={16} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

// ── Star Row ──────────────────────────────────────────────────────────────────
const StarRow = ({ rating, size = 13 }) => (
  <View style={{ flexDirection: 'row', gap: 2 }}>
    {[1, 2, 3, 4, 5].map(s => (
      <MaterialCommunityIcons
        key={s}
        name={s <= rating ? 'star' : 'star-outline'}
        size={size}
        color={s <= rating ? C.amber : C.border}
      />
    ))}
  </View>
);

// ── Verification Banner — same logic as ProfileScreen's VerificationBanner ────
const VerificationBanner = ({ verificationStatus }) => {
  const cfg = VERIF[verificationStatus] || VERIF.NONE;

  return (
    <View style={[styles.verifBanner, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
      <View style={[styles.verifIconWrap, { backgroundColor: cfg.color + '22' }]}>
        <MaterialCommunityIcons name={cfg.icon} size={20} color={cfg.color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.verifTitle, { color: cfg.color }]}>{cfg.label}</Text>
        <Text style={styles.verifSub}>
          {verificationStatus === 'APPROVED'
            ? 'This provider has been verified by our team.'
            : verificationStatus === 'PENDING'
              ? 'Verification is currently under review.'
              : 'This provider has not yet been verified.'}
        </Text>
      </View>
    </View>
  );
};

// ── Review Card ───────────────────────────────────────────────────────────────
const ReviewCard = ({ review }) => {
  const initials = review.customer?.slice(0, 2).toUpperCase() || '??';
  const date = review.created_at
    ? new Date(review.created_at).toLocaleDateString('en-KE', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : null;

  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewTop}>
        <View style={styles.reviewAvatar}>
          <Text style={styles.reviewAvatarText}>{initials}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.reviewAuthor}>{review.customer || 'Customer'}</Text>
          {date && <Text style={styles.reviewDate}>{date}</Text>}
        </View>
        <StarRow rating={review.rating} />
      </View>
      {review.comment ? (
        <Text style={styles.reviewComment}>"{review.comment}"</Text>
      ) : null}
    </View>
  );
};

// ── Average rating helper ─────────────────────────────────────────────────────
const calcAvgRating = (reviews) => {
  if (!reviews?.length) return null;
  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return avg.toFixed(1);
};

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN SCREEN
// ══════════════════════════════════════════════════════════════════════════════
const ProviderProfileScreen = ({ route, navigation }) => {
  const { providerId } = route.params;

  const [provider,       setProvider]       = useState(null);
  const [services,       setServices]       = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [refreshing,     setRefreshing]     = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const fadeAnim  = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(20))[0];

  useEffect(() => { fetchProviderData(); }, []);

  const fetchProviderData = async (isRefresh = false) => {
    try {
      isRefresh ? setRefreshing(true) : setLoading(true);

      const [providerRes, servicesRes] = await Promise.all([
        apiClient.get(`/api/auth/providers/${providerId}/`),
        apiClient.get(`/api/services/?provider=${providerId}`),
      ]);

      setProvider(providerRes.data);
      setServices(
        Array.isArray(servicesRes.data)
          ? servicesRes.data
          : servicesRes.data.results || []
      );

      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]).start();
    } catch (error) {
      console.log('Failed to load provider profile', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => fetchProviderData(true);

  if (loading) return (
    <View style={styles.loaderContainer}>
      <ActivityIndicator size="large" color={C.teal} />
      <Text style={styles.loaderText}>Loading Profile…</Text>
    </View>
  );

  // ── Derived data ──────────────────────────────────────────────────────────
  // Both profile and provider_profile are now proper nested objects
  // from PublicProfileSerializer / PublicProviderProfileSerializer
  const profile    = provider?.profile || {};
  const pProfile   = provider?.provider_profile || {};
  const reviews    = provider?.completed_reviews || [];
  const avgRating  = calcAvgRating(reviews);
  const verStatus  = pProfile.verification_status || 'NONE';

  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 3);

  const initials    = provider?.username?.slice(0, 2).toUpperCase() || 'SP';
  const displayName = provider?.first_name
    ? `${provider.first_name} ${provider.last_name || ''}`.trim()
    : provider?.username;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={C.teal} />

      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.teal} />}
        >
          {/* ── HERO ──────────────────────────────────────────────────────── */}
          <View style={styles.hero}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons name="arrow-left" size={20} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.heroLabel}>Professional Provider</Text>
          </View>

          {/* ── PROFILE CARD ──────────────────────────────────────────────── */}
          <View style={styles.profileCardWrap}>
            <Surface style={styles.profileCard}>

              {/* Avatar + verified badge — mirrors ProfileScreen's cameraBadge pattern */}
              <View style={styles.avatarWrap}>
                {profile.avatar ? (
                  <Avatar.Image size={100} source={{ uri: profile.avatar }} />
                ) : (
                  <Avatar.Text size={100} label={initials} style={styles.avatarFallback} labelStyle={styles.avatarLabel} />
                )}
                {verStatus === 'APPROVED' && (
                  <View style={styles.verifiedBadge}>
                    <MaterialCommunityIcons name="check-decagram" size={18} color="#FFF" />
                  </View>
                )}
              </View>

              <Text style={styles.providerName}>{displayName}</Text>

              {pProfile.headline && (
                <View style={styles.headlinePill}>
                  <Text style={styles.headlineText}>{pProfile.headline}</Text>
                </View>
              )}

              {/* Stats row */}
              <View style={styles.statsRow}>
                <StatItem
                  value={avgRating ?? '—'}
                  label="Rating"
                  icon="star"
                  color={C.amber}
                />
                <View style={styles.statDivider} />
                <StatItem
                  value={`${pProfile.experience_years || 0}y`}
                  label="Exp."
                  icon="timer-outline"
                  color={C.blue}
                />
                <View style={styles.statDivider} />
                <StatItem
                  value={reviews.length}
                  label="Reviews"
                  icon="briefcase-check"
                  color={C.teal}
                />
              </View>

              {/* Location + availability chips */}
              <View style={styles.chipsRow}>
                <Chip icon="map-marker-outline" style={styles.chip} textStyle={styles.chipText}>
                  {profile.location_name || 'Nairobi'}
                </Chip>
                <Chip
                  icon={pProfile.is_available ? 'check-circle-outline' : 'clock-outline'}
                  style={[styles.chip, pProfile.is_available && { backgroundColor: C.greenLight }]}
                  textStyle={[styles.chipText, pProfile.is_available && { color: C.green }]}
                >
                  {pProfile.is_available ? 'Available Now' : 'Busy'}
                </Chip>
              </View>

            </Surface>
          </View>

          <View style={styles.detailsContainer}>

            {/* ── VERIFICATION BANNER ─────────────────────────────────────── */}
            <VerificationBanner verificationStatus={verStatus} />

            {/* ── ABOUT ───────────────────────────────────────────────────── */}
            <SectionCard title="About & Professional Bio" icon="account-details-outline">
              <Text style={styles.bioText}>
                {profile.bio || `Experienced professional providing quality services.`}
              </Text>
              {pProfile.description && (
                <Text style={[styles.bioText, { marginTop: 10, color: C.text }]}>
                  {pProfile.description}
                </Text>
              )}
            </SectionCard>

            {/* ── BUSINESS DETAILS ────────────────────────────────────────── */}
            <SectionCard title="Business Details" icon="information-outline">
              {/* Location — from profile.location_name, same as ProfileScreen */}
              <InfoRow
                icon="map-marker-outline"
                label="Service Area"
                value={profile.location_name || 'Not specified'}
              />
              <InfoRow
                icon="timer-outline"
                label="Experience"
                value={pProfile.experience_years ? `${pProfile.experience_years} years` : 'Not specified'}
              />
              {/* Pricing — negotiable constant, no hourly rate displayed */}
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <MaterialCommunityIcons name="cash-multiple" size={17} color={C.teal} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoLabel}>Pricing</Text>
                  <View style={styles.negotiablePill}>
                    <MaterialCommunityIcons name="handshake-outline" size={13} color={C.teal} />
                    <Text style={styles.negotiableText}>Negotiable — discuss with provider</Text>
                  </View>
                </View>
              </View>

              {/* Verification status row — mirrors ProfileScreen's provider_profile.verification_document row */}
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <MaterialCommunityIcons name="shield-check-outline" size={17} color={C.teal} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoLabel}>Verification Status</Text>
                  <View style={[styles.statusPill, {
                    backgroundColor: VERIF[verStatus]?.bg || '#F4F6FB',
                    borderColor:     VERIF[verStatus]?.border || C.border,
                  }]}>
                    <MaterialCommunityIcons
                      name={VERIF[verStatus]?.icon || 'shield-off-outline'}
                      size={12}
                      color={VERIF[verStatus]?.color || C.grey}
                    />
                    <Text style={[styles.statusPillText, { color: VERIF[verStatus]?.color || C.grey }]}>
                      {VERIF[verStatus]?.label || 'Not Verified'}
                    </Text>
                  </View>
                </View>
              </View>
            </SectionCard>

            {/* ── SERVICES ────────────────────────────────────────────────── */}
            <View style={styles.servicesHeader}>
              <Text style={styles.sectionTitleMain}>Offered Services</Text>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{services.length}</Text>
              </View>
            </View>

            {services.length === 0 ? (
              <View style={styles.reviewsEmpty}>
                <MaterialCommunityIcons name="briefcase-outline" size={32} color={C.teal} />
                <Text style={styles.reviewsEmptyTitle}>No services listed yet</Text>
              </View>
            ) : (
              services.map(service => (
                <Surface key={service.id} style={styles.serviceCard}>
                  <View style={styles.serviceIconBox}>
                    <MaterialCommunityIcons name="tools" size={20} color={C.teal} />
                  </View>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceTitle}>{service.title}</Text>
                    {/* Negotiable constant replaces price display */}
                    <View style={styles.serviceNegotiableRow}>
                      <MaterialCommunityIcons name="handshake-outline" size={12} color={C.teal} />
                      <Text style={styles.serviceNegotiableText}>Price negotiable</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.bookBtn}
                    onPress={() => navigation.navigate('CreateBooking', { providerId: provider.id, serviceId: service.id })}
                  >
                    <MaterialCommunityIcons name="chevron-right" size={20} color="#FFF" />
                  </TouchableOpacity>
                </Surface>
              ))
            )}

            {/* ── REVIEWS ─────────────────────────────────────────────────── */}
            <View style={styles.servicesHeader}>
              <Text style={styles.sectionTitleMain}>Customer Reviews</Text>
              {reviews.length > 0 && (
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>{reviews.length}</Text>
                </View>
              )}
            </View>

            {reviews.length === 0 ? (
              <View style={styles.reviewsEmpty}>
                <View style={styles.reviewsEmptyIcon}>
                  <MaterialCommunityIcons name="star-outline" size={32} color={C.teal} />
                </View>
                <Text style={styles.reviewsEmptyTitle}>No reviews yet</Text>
                <Text style={styles.reviewsEmptySub}>
                  Be the first to review after booking this provider.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.reviewSummaryBar}>
                  <Text style={styles.reviewAvgNumber}>{avgRating}</Text>
                  <View style={{ gap: 4 }}>
                    <StarRow rating={Math.round(parseFloat(avgRating))} size={16} />
                    <Text style={styles.reviewAvgSub}>
                      Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                    </Text>
                  </View>
                </View>

                {visibleReviews.map((review, index) => (
                  <ReviewCard key={review.id ?? index} review={review} />
                ))}

                {reviews.length > 3 && (
                  <TouchableOpacity
                    style={styles.showMoreBtn}
                    onPress={() => setShowAllReviews(prev => !prev)}
                  >
                    <Text style={styles.showMoreText}>
                      {showAllReviews ? 'Show Less' : `Show All ${reviews.length} Reviews`}
                    </Text>
                    <MaterialCommunityIcons
                      name={showAllReviews ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={C.teal}
                    />
                  </TouchableOpacity>
                )}
              </>
            )}

          </View>

          <View style={{ height: 120 }} />
        </ScrollView>

        {/* ── STICKY BOTTOM BAR ──────────────────────────────────────────── */}
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.messageBtn}>
            <MaterialCommunityIcons name="chat-processing-outline" size={20} color={C.teal} />
            <Text style={styles.messageBtnText}>Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.hireBtn, services.length === 0 && { opacity: 0.5 }]}
            onPress={() => services.length > 0 && navigation.navigate('CreateBooking', { providerId: provider.id, serviceId: services[0].id })}
            disabled={services.length === 0}
          >
            <Text style={styles.hireBtnText}>Book Now</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea:       { flex: 1, backgroundColor: C.teal },
  loaderContainer:{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
  loaderText:     { color: C.grey, marginTop: 10 },
  scrollContent:  { backgroundColor: C.bg },

  // Hero
  hero:       { height: 120, backgroundColor: C.teal, paddingHorizontal: 16, paddingTop: 10 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroLabel:  { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginTop: 12, marginLeft: 4 },

  // Profile card
  profileCardWrap: { marginTop: -40, marginHorizontal: 16 },
  profileCard:     { backgroundColor: C.card, borderRadius: 24, padding: 20, alignItems: 'center', elevation: 4 },
  avatarWrap:      { marginBottom: 12, position: 'relative' },
  avatarFallback:  { backgroundColor: C.tealDark },
  avatarLabel:     { color: '#FFF', fontWeight: 'bold' },
  // Verified badge sits bottom-right of avatar — same position as ProfileScreen's cameraBadge
  verifiedBadge:   { position: 'absolute', bottom: 0, right: 0, backgroundColor: C.green, borderRadius: 13, borderWidth: 2, borderColor: '#FFF', padding: 3 },
  providerName:    { fontSize: 22, fontWeight: '800', color: C.text },
  headlinePill:    { backgroundColor: C.tealLight, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginTop: 8 },
  headlineText:    { color: C.teal, fontSize: 12, fontWeight: '700' },

  // Stats
  statsRow:    { flexDirection: 'row', backgroundColor: C.bg, borderRadius: 16, padding: 15, marginVertical: 20, width: '100%' },
  statItem:    { flex: 1, alignItems: 'center' },
  statIconWrap:{ width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  statValue:   { fontSize: 16, fontWeight: '800', color: C.text },
  statLabel:   { fontSize: 10, color: C.grey, fontWeight: '600', textTransform: 'uppercase' },
  statDivider: { width: 1, height: '100%', backgroundColor: C.border },
  chipsRow:    { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  chip:        { backgroundColor: '#F0F0F0', height: 32 },
  chipText:    { fontSize: 11, fontWeight: '600' },

  // Verification banner
  verifBanner:  {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 14,
  },
  verifIconWrap: { width: 42, height: 42, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  verifTitle:    { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  verifSub:      { fontSize: 11, color: C.textSub, lineHeight: 16 },

  // Sections
  detailsContainer: { paddingHorizontal: 16, marginTop: 20 },
  sectionCard:      { backgroundColor: C.card, borderRadius: 20, padding: 16, marginBottom: 16, elevation: 2 },
  sectionHeader:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle:     { fontSize: 15, fontWeight: '800', color: C.text },
  sectionDivider:   { height: 1, backgroundColor: C.border, marginBottom: 15 },
  infoRow:          { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 12 },
  infoIcon:         { width: 34, height: 34, borderRadius: 10, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  infoLabel:        { fontSize: 11, color: C.grey, fontWeight: '600', marginBottom: 4 },
  infoValue:        { fontSize: 14, color: C.text, fontWeight: '600' },
  bioText:          { fontSize: 14, color: C.textSub, lineHeight: 20 },

  // Negotiable pill
  negotiablePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: C.tealLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  negotiableText: { fontSize: 12, fontWeight: '700', color: C.teal },

  // Verification status pill — mirrors ProfileScreen's availPill
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20, borderWidth: 1,
  },
  statusPillText: { fontSize: 12, fontWeight: '700' },

  // Services
  servicesHeader:      { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10, paddingLeft: 4 },
  sectionTitleMain:    { fontSize: 18, fontWeight: '800', color: C.text },
  countPill:           { backgroundColor: C.teal, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10 },
  countPillText:       { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  serviceCard:         { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, padding: 12, borderRadius: 16, marginBottom: 10, elevation: 1 },
  serviceIconBox:      { width: 44, height: 44, borderRadius: 12, backgroundColor: C.tealLight, justifyContent: 'center', alignItems: 'center' },
  serviceInfo:         { flex: 1, marginLeft: 12 },
  serviceTitle:        { fontSize: 15, fontWeight: '700', color: C.text },
  serviceNegotiableRow:{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  serviceNegotiableText:{ fontSize: 12, color: C.teal, fontWeight: '600' },
  bookBtn:             { width: 36, height: 36, borderRadius: 18, backgroundColor: C.teal, justifyContent: 'center', alignItems: 'center' },

  // Reviews
  reviewSummaryBar: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: C.amberLight, borderRadius: 16, padding: 16, marginBottom: 12,
  },
  reviewAvgNumber: { fontSize: 40, fontWeight: '900', color: C.amber },
  reviewAvgSub:    { fontSize: 11, color: C.textSub, fontWeight: '600', marginTop: 2 },
  reviewCard:      { backgroundColor: C.card, borderRadius: 16, padding: 14, marginBottom: 10, elevation: 1 },
  reviewTop:       { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  reviewAvatar:    { width: 36, height: 36, borderRadius: 18, backgroundColor: C.tealLight, justifyContent: 'center', alignItems: 'center' },
  reviewAvatarText:{ fontSize: 12, fontWeight: '800', color: C.teal },
  reviewAuthor:    { fontSize: 13, fontWeight: '700', color: C.text },
  reviewDate:      { fontSize: 11, color: C.grey, marginTop: 1 },
  reviewComment:   { fontSize: 13, color: C.textSub, fontStyle: 'italic', lineHeight: 19, marginTop: 4, borderLeftWidth: 3, borderLeftColor: C.amber, paddingLeft: 10 },
  showMoreBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, marginBottom: 8 },
  showMoreText:    { color: C.teal, fontWeight: '700', fontSize: 13 },
  reviewsEmpty:    { alignItems: 'center', paddingVertical: 32, backgroundColor: C.card, borderRadius: 20, marginBottom: 16, elevation: 1, gap: 8 },
  reviewsEmptyIcon:{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.tealLight, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  reviewsEmptyTitle:{ fontSize: 16, fontWeight: '800', color: C.text },
  reviewsEmptySub: { fontSize: 13, color: C.grey, textAlign: 'center', paddingHorizontal: 40 },

  // Bottom bar
  bottomBar:      { position: 'absolute', bottom: 0, width: '100%', flexDirection: 'row', backgroundColor: C.card, padding: 16, paddingBottom: Platform.OS === 'ios' ? 30 : 16, borderTopWidth: 1, borderTopColor: C.border, gap: 12 },
  messageBtn:     { flex: 1, height: 50, borderRadius: 15, borderWidth: 1.5, borderColor: C.teal, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  messageBtnText: { color: C.teal, fontWeight: '700' },
  hireBtn:        { flex: 2, height: 50, borderRadius: 15, backgroundColor: C.teal, justifyContent: 'center', alignItems: 'center' },
  hireBtnText:    { color: '#FFF', fontWeight: '800', fontSize: 16 },
});

export default ProviderProfileScreen;
