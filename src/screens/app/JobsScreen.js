import React, { useContext, useEffect, useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
  RefreshControl,
  Animated,
  TouchableOpacity,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  ActivityIndicator,
  Modal,
  Portal,
  TextInput,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

// ── Palette ────────────────────────────────────────────────────────────────────
const C = {
  bg:         '#F7F4EF',
  card:       '#FFFFFF',
  teal:       '#0D7377',
  tealLight:  '#E0F4F5',
  tealDark:   '#085255',
  amber:      '#F4A24A',
  amberLight: '#FEF3E2',
  red:        '#D64045',
  redLight:   '#FDECEA',
  blue:       '#2B5BE5',
  blueLight:  '#EAF0FF',
  green:      '#1D8A45',
  greenLight: '#E6F5EC',
  grey:       '#8A8E99',
  text:       '#1A1C22',
  textSub:    '#6B7280',
  border:     '#E8E4DC',
  shadow:     '#0D7377',
};

// ── Status config ──────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  REQUESTED: { color: C.amber,  bg: C.amberLight, icon: 'clock-outline',       label: 'Requested' },
  ACCEPTED:  { color: C.teal,   bg: C.tealLight,  icon: 'check-circle-outline', label: 'Accepted'  },
  COMPLETED: { color: C.blue,   bg: C.blueLight,  icon: 'flag-checkered',       label: 'Completed' },
  CANCELLED: { color: C.red,    bg: C.redLight,   icon: 'close-circle-outline', label: 'Cancelled' },
};

// ── Confirmation helpers ───────────────────────────────────────────────────────
const confirmAction = ({ title, message, confirmText, confirmStyle = 'default', onConfirm }) => {
  Alert.alert(
    title,
    message,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: confirmText, style: confirmStyle, onPress: onConfirm },
    ],
    { cancelable: true }
  );
};

// ── Star Rating ────────────────────────────────────────────────────────────────
const StarRow = ({ rating }) => (
  <View style={{ flexDirection: 'row', gap: 2, marginBottom: 4 }}>
    {[1, 2, 3, 4, 5].map(s => (
      <MaterialCommunityIcons
        key={s}
        name={s <= rating ? 'star' : 'star-outline'}
        size={13}
        color={s <= rating ? C.amber : C.border}
      />
    ))}
  </View>
);

// ── Stat Tile ──────────────────────────────────────────────────────────────────
const StatTile = ({ number, label, icon, color, bg }) => (
  <View style={[styles.statTile, { backgroundColor: bg }]}>
    <MaterialCommunityIcons name={icon} size={18} color={color} />
    <Text style={[styles.statNumber, { color }]}>{number}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

// ── Job Card ───────────────────────────────────────────────────────────────────
const JobCard = ({ item, user, onStatusUpdate, onReview, actionLoading }) => {
  const isProvider   = user?.user_type === 'PROVIDER';
  const customerName = item.customer?.username ?? 'Unknown';
  const providerName = item.service_details?.provider?.username ?? 'Unknown';
  const cfg          = STATUS_CONFIG[item.status] || { color: C.grey, bg: '#F0F0F0', icon: 'help-circle-outline', label: item.status };
  const isLoading    = actionLoading === item.id;
  const fadeAnim     = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, []);

  const handleReject = () => {
    confirmAction({
      title: 'Reject Job Request?',
      message: 'This will cancel the booking. The customer will be notified. Are you sure?',
      confirmText: 'Yes, Reject',
      confirmStyle: 'destructive',
      onConfirm: () => onStatusUpdate(item.id, 'CANCELLED'),
    });
  };

  const handleAccept = () => {
    confirmAction({
      title: 'Accept Job Request?',
      message: `You are confirming that you will handle this booking on ${new Date(item.scheduled_date).toDateString()}. Proceed?`,
      confirmText: 'Yes, Accept',
      confirmStyle: 'default',
      onConfirm: () => onStatusUpdate(item.id, 'ACCEPTED'),
    });
  };

  const handleComplete = () => {
    confirmAction({
      title: 'Mark as Completed?',
      message: 'Only mark this job as complete if the work has been fully delivered to the customer. This action cannot be undone.',
      confirmText: 'Yes, Complete',
      confirmStyle: 'default',
      onConfirm: () => onStatusUpdate(item.id, 'COMPLETED'),
    });
  };

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim }]}>
      <View style={[styles.cardAccent, { backgroundColor: cfg.color }]} />

      <View style={styles.cardBody}>
        <View style={styles.cardHeaderRow}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.service_details?.title || 'Service Request'}
            </Text>
            <Text style={styles.cardDate}>
              📅  {new Date(item.scheduled_date).toDateString()}
            </Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
            <MaterialCommunityIcons name={cfg.icon} size={12} color={cfg.color} />
            <Text style={[styles.statusPillText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        <View style={styles.cardDivider} />

        <Text style={styles.cardDesc} numberOfLines={2}>
          {item.problem_description}
        </Text>

        <View style={styles.partyRow}>
          <MaterialCommunityIcons
            name={isProvider ? 'account-circle-outline' : 'briefcase-account-outline'}
            size={15} color={C.teal}
          />
          <Text style={styles.partyLabel}>
            {isProvider ? 'Customer' : 'Provider'}
          </Text>
          <Text style={styles.partyName}>
            {isProvider ? customerName : providerName}
          </Text>
        </View>

        {item.review && (
          <View style={styles.reviewBlock}>
            <StarRow rating={item.review.rating} />
            <Text style={styles.reviewComment} numberOfLines={2}>
              "{item.review.comment}"
            </Text>
          </View>
        )}
      </View>

      {isProvider && item.status === 'REQUESTED' && (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.rejectBtn]}
            onPress={handleReject}
            disabled={isLoading}
          >
            {isLoading
              ? <ActivityIndicator size={14} color={C.red} />
              : <><MaterialCommunityIcons name="close" size={14} color={C.red} /><Text style={[styles.actionBtnText, { color: C.red }]}>Reject</Text></>
            }
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.acceptBtn]}
            onPress={handleAccept}
            disabled={isLoading}
          >
            {isLoading
              ? <ActivityIndicator size={14} color="#FFF" />
              : <><MaterialCommunityIcons name="check" size={14} color="#FFF" /><Text style={[styles.actionBtnText, { color: '#FFF' }]}>Accept</Text></>
            }
          </TouchableOpacity>
        </View>
      )}

      {isProvider && item.status === 'ACCEPTED' && (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.completeBtn]}
            onPress={handleComplete}
            disabled={isLoading}
          >
            {isLoading
              ? <ActivityIndicator size={14} color="#FFF" />
              : <><MaterialCommunityIcons name="flag-checkered" size={14} color="#FFF" /><Text style={[styles.actionBtnText, { color: '#FFF' }]}>Mark as Completed</Text></>
            }
          </TouchableOpacity>
        </View>
      )}

      {!isProvider && item.status === 'COMPLETED' && !item.review && (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.reviewBtn]}
            onPress={() => onReview(item.id)}
          >
            <MaterialCommunityIcons name="star-outline" size={14} color="#FFF" />
            <Text style={[styles.actionBtnText, { color: '#FFF' }]}>Leave a Review</Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN SCREEN
// ══════════════════════════════════════════════════════════════════════════════
const JobsScreen = () => {
  const { user } = useContext(AuthContext);
  const [jobs,           setJobs]           = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [refreshing,     setRefreshing]     = useState(false);
  const [actionLoading,  setActionLoading]  = useState(null);

  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [selectedBookingId,  setSelectedBookingId]  = useState(null);
  const [rating,             setRating]             = useState('5');
  const [comment,            setComment]            = useState('');

  useEffect(() => { fetchJobs(); }, []);

  const fetchJobs = async (isRefresh = false) => {
    try {
      isRefresh ? setRefreshing(true) : setLoading(true);
      const response = await apiClient.get('/api/bookings/jobs/');
      setJobs(response.data);
    } catch (error) {
      console.log('Failed to load jobs', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => fetchJobs(true);

  const submitReview = async () => {
    if (!rating || !comment) {
      Alert.alert('Incomplete', 'Please provide both a rating and a comment.');
      return;
    }
    try {
      setLoading(true);
      await apiClient.post('/api/bookings/reviews/', {
        booking: selectedBookingId,
        rating:  parseInt(rating),
        comment,
      });
      Alert.alert('Thank you!', 'Your review has been submitted.');
      setReviewModalVisible(false);
      setComment('');
      setRating('5');
      fetchJobs();
    } catch (error) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (bookingId, newStatus) => {
    try {
      setActionLoading(bookingId);
      const response = await apiClient.post(
        `/api/bookings/jobs/${bookingId}/change_status/`,
        { status: newStatus }
      );
      setJobs(prev => prev.map(j => j.id === bookingId ? { ...j, status: response.data.status } : j));
      Alert.alert('Done', `Booking ${newStatus.toLowerCase()} successfully.`);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  const stats = useMemo(() => ({
    requested: jobs.filter(j => j.status === 'REQUESTED').length,
    active:    jobs.filter(j => j.status === 'ACCEPTED').length,
    completed: jobs.filter(j => j.status === 'COMPLETED').length,
  }), [jobs]);

  const isProvider = user?.user_type === 'PROVIDER';

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>

        {/* ── HEADER ──────────────────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.screenTitle}>
                {isProvider ? 'Job Requests' : 'My Bookings'}
              </Text>
              <Text style={styles.screenSub}>Pull down to refresh</Text>
            </View>
            <View style={styles.headerBadge}>
              <MaterialCommunityIcons
                name={isProvider ? 'briefcase-outline' : 'calendar-check-outline'}
                size={20} color={C.teal}
              />
            </View>
          </View>

          <View style={styles.statsRow}>
            <StatTile number={stats.requested} label="Pending"   icon="clock-outline"   color={C.amber} bg={C.amberLight} />
            <StatTile number={stats.active}    label="Active"    icon="lightning-bolt"   color={C.teal}  bg={C.tealLight}  />
            <StatTile number={stats.completed} label="Completed" icon="flag-checkered"   color={C.blue}  bg={C.blueLight}  />
          </View>
        </View>

        {/* ── CONTENT ─────────────────────────────────────────────────────── */}
        {loading && !refreshing ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={C.teal} />
            <Text style={styles.loaderText}>Loading…</Text>
          </View>
        ) : jobs.length === 0 ? (
          <FlatList
            data={[]}
            renderItem={null}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <View style={styles.emptyIcon}>
                  <MaterialCommunityIcons name="inbox-outline" size={44} color={C.teal} />
                </View>
                <Text style={styles.emptyTitle}>Nothing here yet</Text>
                <Text style={styles.emptySub}>Activity will appear here once it starts.</Text>
              </View>
            }
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.teal} colors={[C.teal]} />}
          />
        ) : (
          <FlatList
            data={jobs}
            keyExtractor={item => item.id.toString()}
            renderItem={({ item }) => (
              <JobCard
                item={item}
                user={user}
                onStatusUpdate={handleStatusUpdate}
                onReview={id => { setSelectedBookingId(id); setReviewModalVisible(true); }}
                actionLoading={actionLoading}
              />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={C.teal}
                colors={[C.teal]}
                progressBackgroundColor={C.card}
              />
            }
          />
        )}

        {/* ── REVIEW MODAL ─────────────────────────────────────────────────
            FIX: KeyboardAvoidingView must live INSIDE the Modal content,
            not wrapping Portal. Portal renders in a separate React root so
            anything outside it has zero effect on the keyboard layout.
        ──────────────────────────────────────────────────────────────────── */}
        <Portal>
          <Modal
            visible={reviewModalVisible}
            onDismiss={() => setReviewModalVisible(false)}
            contentContainerStyle={styles.modalOuter}
          >
            {/* KeyboardAvoidingView is now INSIDE the modal */}
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
              {/* ScrollView lets the content scroll up on smaller screens */}
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalScroll}
              >
                <View style={styles.modalHandle} />

                <View style={styles.modalHeader}>
                  <MaterialCommunityIcons name="star-circle-outline" size={28} color={C.amber} />
                  <Text style={styles.modalTitle}>Rate this Service</Text>
                </View>

                <Text style={styles.modalSub}>Your honest feedback helps the community.</Text>

                <TextInput
                  label="Rating (1–5)"
                  value={rating}
                  onChangeText={setRating}
                  keyboardType="numeric"
                  mode="outlined"
                  outlineColor={C.border}
                  activeOutlineColor={C.teal}
                  style={styles.modalInput}
                />
                <TextInput
                  label="Share your experience…"
                  value={comment}
                  onChangeText={setComment}
                  multiline
                  numberOfLines={4}
                  mode="outlined"
                  outlineColor={C.border}
                  activeOutlineColor={C.teal}
                  style={styles.modalInput}
                />

                <TouchableOpacity
                  style={[styles.submitBtn, loading && { opacity: 0.65 }]}
                  onPress={submitReview}
                  disabled={loading}
                >
                  {loading
                    ? <ActivityIndicator size={18} color="#FFF" />
                    : <><MaterialCommunityIcons name="send" size={16} color="#FFF" /><Text style={styles.submitBtnText}>Submit Review</Text></>
                  }
                </TouchableOpacity>
              </ScrollView>
            </KeyboardAvoidingView>
          </Modal>
        </Portal>

      </SafeAreaView>
    </SafeAreaProvider>
  );
};

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.teal },

  // Header
  header: {
    backgroundColor: C.teal,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  screenTitle: { fontSize: 26, fontWeight: '800', color: '#FFF', letterSpacing: -0.5 },
  screenSub:   { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  headerBadge: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center', alignItems: 'center',
  },

  // Stats
  statsRow: { flexDirection: 'row', gap: 10 },
  statTile: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, borderRadius: 16, gap: 4,
  },
  statNumber: { fontSize: 20, fontWeight: '900' },
  statLabel:  { fontSize: 10, fontWeight: '600', color: C.textSub, textTransform: 'uppercase', letterSpacing: 0.4 },

  // List
  listContent: { padding: 16, paddingBottom: 50, backgroundColor: C.bg, flexGrow: 1 },
  loaderWrap:  { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg, gap: 10 },
  loaderText:  { color: C.grey, fontSize: 14 },

  // Empty
  emptyWrap:  { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100, gap: 10 },
  emptyIcon:  { width: 88, height: 88, borderRadius: 44, backgroundColor: C.tealLight, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.text },
  emptySub:   { fontSize: 13, color: C.grey, textAlign: 'center', paddingHorizontal: 40 },

  // Card
  card: {
    backgroundColor: C.card,
    borderRadius: 20,
    marginBottom: 14,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 10,
  },
  cardAccent:    { height: 4 },
  cardBody:      { padding: 16 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  cardTitle:     { fontSize: 15, fontWeight: '800', color: C.text, letterSpacing: -0.2 },
  cardDate:      { fontSize: 11, color: C.grey, marginTop: 3 },
  cardDivider:   { height: 1, backgroundColor: C.border, marginBottom: 12 },
  cardDesc:      { fontSize: 13, color: C.textSub, lineHeight: 19, marginBottom: 12 },

  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  statusPillText: { fontSize: 11, fontWeight: '700' },

  partyRow:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  partyLabel:{ fontSize: 11, color: C.grey, textTransform: 'uppercase', letterSpacing: 0.4, fontWeight: '600' },
  partyName: { fontSize: 13, fontWeight: '700', color: C.text, marginLeft: 2 },

  reviewBlock: {
    marginTop: 12, padding: 12,
    backgroundColor: C.amberLight,
    borderRadius: 12, borderLeftWidth: 3, borderLeftColor: C.amber,
  },
  reviewComment: { fontSize: 12, color: C.textSub, fontStyle: 'italic', lineHeight: 17 },

  // Actions
  actionsRow: {
    flexDirection: 'row', gap: 10,
    paddingHorizontal: 16, paddingBottom: 14,
  },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 11, borderRadius: 12,
  },
  actionBtnText: { fontSize: 13, fontWeight: '700' },
  rejectBtn:   { backgroundColor: C.redLight, borderWidth: 1.5, borderColor: C.red },
  acceptBtn:   { backgroundColor: C.teal },
  completeBtn: { backgroundColor: C.blue },
  reviewBtn:   { backgroundColor: C.amber },

  // Modal
  // modalOuter: the white bottom-sheet container
  modalOuter: {
    backgroundColor: C.card,
    marginHorizontal: 0,
    marginBottom: 0,
    marginTop: 'auto',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    // No padding here — let ScrollView handle it
  },
  // modalScroll: inner padding so content breathes
  modalScroll: {
    padding: 24,
    paddingBottom: 36, // extra breathing room above home indicator
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: C.border,
    alignSelf: 'center', marginBottom: 20,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  modalTitle:  { fontSize: 20, fontWeight: '800', color: C.text },
  modalSub:    { fontSize: 13, color: C.grey, marginBottom: 20 },
  modalInput:  { marginBottom: 14, backgroundColor: C.card },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, borderRadius: 14,
    backgroundColor: C.teal, marginTop: 4,
  },
  submitBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
});

export default JobsScreen;
