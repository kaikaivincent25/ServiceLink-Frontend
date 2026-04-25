import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  TextInput,
  ActivityIndicator,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

// ── Design Tokens ─────────────────────────────────────────────────────────────
const T = {
  ink:        '#0F1923',
  inkMid:     '#2C3E50',
  inkLight:   '#5D7184',
  cream:      '#FAF8F5',
  gold:       '#C9922A',
  goldLight:  '#FDF3E3',
  goldMid:    '#F0C97A',
  teal:       '#0D7377',
  tealLight:  '#E0F4F5',
  white:      '#FFFFFF',
  border:     '#E8E2D9',
  borderFocus:'#0F1923',
  error:      '#C0392B',
  errorLight: '#FDECEA',
  shadow:     '#0F1923',
};

// ── Field definitions ─────────────────────────────────────────────────────────
const FIELDS = [
  {
    key:          'scheduledDate',
    label:        'Preferred Date',
    placeholder:  'YYYY-MM-DD',
    icon:         'calendar-month-outline',
    accentColor:  T.teal,
    accentBg:     T.tealLight,
    keyboardType: 'default',
    multiline:    false,
    hint:         'Enter the date you need the service',
  },
  {
    key:          'location',
    label:        'Service Location',
    placeholder:  'e.g. Nairobi, Westlands',
    icon:         'map-marker-outline',
    accentColor:  T.gold,
    accentBg:     T.goldLight,
    keyboardType: 'default',
    multiline:    false,
    hint:         'Where should the provider come to?',
  },
  {
    key:          'problemDescription',
    label:        'Describe the Problem',
    placeholder:  'Briefly explain what you need done…',
    icon:         'text-box-edit-outline',
    accentColor:  T.inkMid,
    accentBg:     '#EEF2F7',
    keyboardType: 'default',
    multiline:    true,
    hint:         'The more detail you give, the better the match',
  },
];

// ── Staggered entrance ────────────────────────────────────────────────────────
const FadeSlideIn = ({ children, delay = 0 }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 450, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 450, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
};

// ═════════════════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ═════════════════════════════════════════════════════════════════════════════
const CreateBookingScreen = ({ route, navigation }) => {
  // ── Unchanged state ───────────────────────────────────────────────────────
  const { serviceId } = route.params;
  const [scheduledDate,      setScheduledDate]      = useState('');
  const [location,           setLocation]           = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [loading,            setLoading]            = useState(false);

  // ── UI-only state ─────────────────────────────────────────────────────────
  const [focused, setFocused] = useState(null);
  const btnScale = useRef(new Animated.Value(1)).current;

  // ── Header animation ──────────────────────────────────────────────────────
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerSlide   = useRef(new Animated.Value(-16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(headerSlide,   { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Value map — keeps form state accessible by field key ─────────────────
  const values   = { scheduledDate, location, problemDescription };
  const setters  = {
    scheduledDate:      setScheduledDate,
    location:           setLocation,
    problemDescription: setProblemDescription,
  };

  // ── Unchanged booking logic ───────────────────────────────────────────────
  const handleBooking = async () => {
    if (!scheduledDate || !location || !problemDescription) {
      alert('Please complete all fields');
      return;
    }

    const payload = {
      service:             serviceId,
      scheduled_date:      scheduledDate,
      location_text:       location,
      problem_description: problemDescription,
    };

    try {
      setLoading(true);
      await apiClient.post('/api/bookings/jobs/', payload);
      alert('Booking Request Sent. Await provider confirmation.');
      navigation.goBack();
    } catch (error) {
      console.log(error.response?.data || error.message);
      alert('Failed to place booking');
    } finally {
      setLoading(false);
    }
  };

  // ── Button press animation ────────────────────────────────────────────────
  const onBtnPressIn  = () => Animated.spring(btnScale, { toValue: 0.96, useNativeDriver: true, speed: 40 }).start();
  const onBtnPressOut = () => Animated.spring(btnScale, { toValue: 1,    useNativeDriver: true, speed: 40 }).start();

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>

      {/* ── Dark header banner ──────────────────────────────────────────── */}
      <View style={styles.banner}>
        {/* Decorative rings */}
        <View style={styles.ring1} />
        <View style={styles.ring2} />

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
          styles.bannerContent,
          { opacity: headerOpacity, transform: [{ translateY: headerSlide }] },
        ]}>
          <Text style={styles.eyebrow}>NEW BOOKING</Text>
          <Text style={styles.bannerTitle}>Book a Service</Text>
          <Text style={styles.bannerSub}>Schedule with confidence — providers are notified instantly</Text>
        </Animated.View>

        {/* Decorative icon */}
        <View style={styles.bannerIconBox}>
          <MaterialCommunityIcons name="calendar-check-outline" size={28} color="rgba(201,146,42,0.6)" />
        </View>
      </View>

      {/* ── Scrollable body ─────────────────────────────────────────────── */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* ── Steps header ────────────────────────────────────────── */}
          <FadeSlideIn delay={80}>
            <View style={styles.stepsRow}>
              {FIELDS.map((f, i) => (
                <React.Fragment key={f.key}>
                  <View style={[
                    styles.stepDot,
                    values[f.key] ? styles.stepDotDone : focused === f.key ? styles.stepDotActive : {},
                  ]}>
                    {values[f.key]
                      ? <MaterialCommunityIcons name="check" size={10} color={T.white} />
                      : <Text style={styles.stepDotNum}>{i + 1}</Text>
                    }
                  </View>
                  {i < FIELDS.length - 1 && (
                    <View style={[styles.stepLine, values[f.key] && styles.stepLineDone]} />
                  )}
                </React.Fragment>
              ))}
            </View>
          </FadeSlideIn>

          {/* ── Field cards ─────────────────────────────────────────── */}
          {FIELDS.map((field, index) => {
            const isFocused = focused === field.key;
            const hasValue  = !!values[field.key];

            return (
              <FadeSlideIn key={field.key} delay={140 + index * 80}>
                <View style={[
                  styles.fieldCard,
                  isFocused && styles.fieldCardFocused,
                  hasValue  && styles.fieldCardDone,
                ]}>
                  {/* Card top: icon box + label */}
                  <View style={styles.fieldHeader}>
                    <View style={[
                      styles.fieldIconBox,
                      { backgroundColor: isFocused || hasValue ? field.accentBg : '#F1F5F9' },
                    ]}>
                      <MaterialCommunityIcons
                        name={field.icon}
                        size={18}
                        color={isFocused || hasValue ? field.accentColor : T.inkLight}
                      />
                    </View>
                    <Text style={[
                      styles.fieldLabel,
                      (isFocused || hasValue) && { color: T.ink },
                    ]}>
                      {field.label}
                    </Text>
                    {hasValue && (
                      <MaterialCommunityIcons name="check-circle" size={16} color={T.teal} style={{ marginLeft: 'auto' }} />
                    )}
                  </View>

                  {/* Input */}
                  <TextInput
                    value={values[field.key]}
                    onChangeText={val => setters[field.key](val)}
                    placeholder={field.placeholder}
                    placeholderTextColor="#AAB4C0"
                    multiline={field.multiline}
                    numberOfLines={field.multiline ? 4 : 1}
                    keyboardType={field.keyboardType}
                    mode="flat"
                    underlineColor="transparent"
                    activeUnderlineColor="transparent"
                    style={[
                      styles.fieldInput,
                      field.multiline && styles.fieldInputMulti,
                    ]}
                    onFocus={() => setFocused(field.key)}
                    onBlur={() => setFocused(null)}
                    theme={{ colors: { text: T.ink } }}
                  />

                  {/* Hint */}
                  <Text style={styles.fieldHint}>{field.hint}</Text>
                </View>
              </FadeSlideIn>
            );
          })}

          {/* ── Reassurance strip ───────────────────────────────────── */}
          <FadeSlideIn delay={420}>
            <View style={styles.assuranceRow}>
              {[
                { icon: 'shield-check-outline',   label: 'Verified providers' },
                { icon: 'clock-fast',             label: 'Quick confirmation' },
                { icon: 'lock-outline',           label: 'Safe & secure'      },
              ].map((a, i) => (
                <View key={i} style={styles.assuranceItem}>
                  <MaterialCommunityIcons name={a.icon} size={16} color={T.teal} />
                  <Text style={styles.assuranceText}>{a.label}</Text>
                </View>
              ))}
            </View>
          </FadeSlideIn>

          {/* ── Submit button ────────────────────────────────────────── */}
          <FadeSlideIn delay={500}>
            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
              <TouchableOpacity
                style={[styles.submitBtn, loading && { opacity: 0.7 }]}
                onPress={handleBooking}
                onPressIn={onBtnPressIn}
                onPressOut={onBtnPressOut}
                disabled={loading}
                activeOpacity={1}
              >
                {loading ? (
                  <ActivityIndicator size={20} color={T.white} />
                ) : (
                  <>
                    <MaterialCommunityIcons name="calendar-check" size={18} color={T.white} />
                    <Text style={styles.submitBtnText}>Confirm Booking</Text>
                    <View style={styles.submitArrow}>
                      <MaterialCommunityIcons name="arrow-right" size={14} color={T.ink} />
                    </View>
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          </FadeSlideIn>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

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
    paddingBottom: 36,
    overflow: 'hidden',
  },
  ring1: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    borderWidth: 1, borderColor: 'rgba(201,146,42,0.1)',
    top: -70, right: -50,
  },
  ring2: {
    position: 'absolute', width: 110, height: 110, borderRadius: 55,
    borderWidth: 1, borderColor: 'rgba(201,146,42,0.07)',
    bottom: -20, left: 30,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.10)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
  },
  bannerContent:  { marginBottom: 16 },
  eyebrow: {
    fontSize: 10, fontWeight: '800',
    color: T.goldMid, letterSpacing: 3, marginBottom: 8,
  },
  bannerTitle: {
    fontSize: 28, fontWeight: '900',
    color: T.white, letterSpacing: -0.4, marginBottom: 8,
  },
  bannerSub: {
    fontSize: 13, color: 'rgba(255,255,255,0.45)', lineHeight: 19,
  },
  bannerIconBox: {
    position: 'absolute', right: 22, bottom: 28,
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: 'rgba(201,146,42,0.08)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(201,146,42,0.15)',
  },

  // ── Scroll body ───────────────────────────────────────────────────────────
  scroll: {
    backgroundColor: T.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -16,
    padding: 22,
    paddingBottom: 48,
  },

  // ── Step tracker ──────────────────────────────────────────────────────────
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  stepDot: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#DDE3EA',
    justifyContent: 'center', alignItems: 'center',
  },
  stepDotActive: { backgroundColor: T.gold },
  stepDotDone:   { backgroundColor: T.teal },
  stepDotNum:    { fontSize: 10, fontWeight: '800', color: '#8A9BB0' },
  stepLine:      { flex: 1, height: 2, backgroundColor: '#DDE3EA', marginHorizontal: 4 },
  stepLineDone:  { backgroundColor: T.teal },

  // ── Field card ────────────────────────────────────────────────────────────
  fieldCard: {
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: T.border,
    // Subtle shadow
    elevation: 2,
    shadowColor: T.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  fieldCardFocused: {
    borderColor: T.ink,
    shadowOpacity: 0.12,
  },
  fieldCardDone: {
    borderColor: 'rgba(13,115,119,0.35)',
  },

  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  fieldIconBox: {
    width: 32, height: 32, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 13, fontWeight: '700',
    color: T.inkLight, letterSpacing: 0.1,
  },

  fieldInput: {
    backgroundColor: '#F7F9FB',
    borderRadius: 12,
    fontSize: 15,
    color: T.ink,
    minHeight: 48,
    paddingHorizontal: 4,
  },
  fieldInputMulti: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  fieldHint: {
    fontSize: 11, color: '#A0AEBA',
    marginTop: 8, letterSpacing: 0.1,
  },

  // ── Assurance strip ───────────────────────────────────────────────────────
  assuranceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: T.tealLight,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(13,115,119,0.15)',
  },
  assuranceItem: {
    alignItems: 'center', gap: 5,
  },
  assuranceText: {
    fontSize: 10, fontWeight: '600',
    color: T.teal, textAlign: 'center',
    letterSpacing: 0.2,
  },

  // ── Submit button ─────────────────────────────────────────────────────────
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: T.ink,
    borderRadius: 18,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(201,146,42,0.3)',
    elevation: 6,
    shadowColor: T.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
  },
  submitBtnText: {
    fontSize: 15, fontWeight: '800',
    color: T.white, letterSpacing: 0.3,
    flex: 1, textAlign: 'center',
  },
  submitArrow: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: T.goldMid,
    justifyContent: 'center', alignItems: 'center',
  },
});

export default CreateBookingScreen;