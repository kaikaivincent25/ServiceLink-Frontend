

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
  Animated,       // Entrance fade + pulse animation
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'; // Notch-aware
import { MaterialCommunityIcons } from '@expo/vector-icons';
import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

const VerificationScreen = ({ route, navigation }) => {
  const { planId, plan } = route.params;

  // ── State ─────────────────────────────────────────────────────────────────
  const [phoneNumber,    setPhoneNumber]    = useState('');
  const [loading,        setLoading]        = useState(false);
  const [transactionId,  setTransactionId]  = useState(null);
  const [status,         setStatus]         = useState('PENDING');

  const intervalRef = useRef(null);
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(32)).current;
  // Pulse: the green spinner circle gently scales up/down while processing
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ── Entrance animation ────────────────────────────────────────────────────
  // Runs once on mount — card fades in and slides up from below
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Pulse animation ───────────────────────────────────────────────────────
  // Loops forever while the processing screen is visible
  // Scale oscillates between 1.0 and 1.08 giving the spinner circle a heartbeat feel
  useEffect(() => {
    if (transactionId && status === 'PENDING') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0,  duration: 800, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1); // Reset when not processing
    }
  }, [transactionId, status]);

  // ── Polling effect ────────────────────────────────────────────────────────
  // Starts a 5-second polling interval once we have a transactionId
  // Cleans up the interval when the component unmounts or status changes
  useEffect(() => {
    if (transactionId && status === 'PENDING') {
      intervalRef.current = setInterval(() => {
        checkStatus();
      }, 5000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [transactionId, status]);

  // ── Initiate Payment ──────────────────────────────────────────────────────
  // POSTs plan_id and phone_number to the STK push endpoint
  // On success, stores the checkout_request_id to begin polling
  const initiatePayment = async () => {
    if (!phoneNumber) {
      Alert.alert('Missing Info', 'Please enter your M-Pesa phone number');
      return;
    }

    setLoading(true);

    try {
      const response = await apiClient.post('/api/payments/initiate-stk/', {
        plan_id:      planId,
        phone_number: phoneNumber,
      });

      setTransactionId(response.data.checkout_request_id);
      setStatus('PENDING');
    } catch (err) {
      setLoading(false);
      Alert.alert('Connection Error', 'Failed to initiate payment.');
    }
  };

  // ── Stop Polling ──────────────────────────────────────────────────────────
  // Clears the interval — called on COMPLETED or FAILED status
  const stopPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  // ── Check Status ──────────────────────────────────────────────────────────
  // Polls GET /api/payments/transaction-status/{id}/
  // Navigates to Success on COMPLETED; shows Alert and resets on FAILED
  const checkStatus = async () => {
    try {
      const response = await apiClient.get(
        `/api/payments/transaction-status/${transactionId}/`
      );

      const data = response.data;
      setStatus(data.status);

      if (data.status === 'COMPLETED') {
        stopPolling();
        navigation.replace('Success', {
          plan,
          receipt: data.receipt_number,
          endDate: data.end_date,
        });
      }

      if (data.status === 'FAILED') {
        stopPolling();
        Alert.alert(
          'Payment Failed',
          data.result_desc || 'Transaction failed or was cancelled.'
        );
        // Reset back to the payment form
        setTransactionId(null);
        setLoading(false);
        setStatus('PENDING');
      }
    } catch (err) {
      // Network error during polling — stop polling and reset silently
      stopPolling();
      setTransactionId(null);
      setLoading(false);
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // ── PROCESSING STATE VIEW
  // ══════════════════════════════════════════════════════════════════════════
  // Shown after initiatePayment succeeds, while polling for COMPLETED/FAILED
  if (transactionId && status === 'PENDING') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="light-content" backgroundColor="#1A3C6E" />

        <View style={styles.processingContainer}>

          {/* ── Decorative background circles ─────────────────────────── */}
          <View style={styles.bgCircle1} />
          <View style={styles.bgCircle2} />

          {/* ── Processing card ───────────────────────────────────────── */}
          <View style={styles.processingCard}>

            {/* Pulsing spinner circle */}
            <Animated.View
              style={[
                styles.spinnerRing,
                { transform: [{ scale: pulseAnim }] },
              ]}
            >
              {/* Inner circle with the actual spinner */}
              <View style={styles.spinnerInner}>
                <ActivityIndicator size="large" color="#2e7d32" />
              </View>
            </Animated.View>

            {/* Status title */}
            <Text style={styles.processingTitle}>Awaiting Confirmation</Text>

            {/* Amount being charged */}
            <Text style={styles.processingAmount}>KES {plan.price}</Text>

            {/* Divider */}
            <View style={styles.processingDivider} />

            {/* Phone number info row */}
            <View style={styles.phoneRow}>
              <View style={styles.phoneIconBox}>
                <MaterialCommunityIcons name="cellphone" size={18} color="#1A3C6E" />
              </View>
              <View>
                <Text style={styles.phoneLabel}>Prompt sent to</Text>
                <Text style={styles.phoneNumber}>+254 {phoneNumber}</Text>
              </View>
            </View>

            {/* Instruction hint */}
            <View style={styles.hintBox}>
              <MaterialCommunityIcons name="information-outline" size={15} color="#1A3C6E" />
              <Text style={styles.hintText}>
                Enter your M-Pesa PIN on your phone to complete the payment. This screen updates automatically.
              </Text>
            </View>

            {/* Cancel button — lets user abort and go back */}
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => {
                stopPolling();
                setTransactionId(null);
                setLoading(false);
                setStatus('PENDING');
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelBtnText}>Cancel Transaction</Text>
            </TouchableOpacity>

          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // ── MAIN PAYMENT FORM
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3C6E" />

      {/* KeyboardAvoidingView prevents the keyboard from obscuring the input on iOS */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.formContainer}>

          {/* ── Decorative background circles ───────────────────────── */}
          <View style={styles.bgCircle1} />
          <View style={styles.bgCircle2} />

          {/* ── Back button ──────────────────────────────────────────── */}
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            disabled={loading}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="arrow-left" size={20} color="#FFF" />
          </TouchableOpacity>

          {/* ── Page title ───────────────────────────────────────────── */}
          <Animated.View
            style={[
              styles.titleBlock,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <Text style={styles.screenTitle}>Complete Payment</Text>
            <Text style={styles.screenSubtitle}>
              Confirm your subscription below
            </Text>
          </Animated.View>

          {/* ── Payment card ─────────────────────────────────────────── */}
          <Animated.View
            style={[
              styles.card,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >

            {/* ── Plan summary row ─────────────────────────────────── */}
            <View style={styles.planSummaryRow}>
              {/* Plan tier label */}
              <View style={styles.planTierBadge}>
                <MaterialCommunityIcons name="shield-star-outline" size={14} color="#1A3C6E" />
                <Text style={styles.planTierText}>{plan.tier}</Text>
              </View>
              {/* Duration pill */}
              <View style={styles.durationPill}>
                <MaterialCommunityIcons name="clock-outline" size={13} color="#555" />
                <Text style={styles.durationText}>{plan.duration_days} Days</Text>
              </View>
            </View>

            {/* ── Price display ────────────────────────────────────── */}
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Total Amount</Text>
              <Text style={styles.priceValue}>KES {plan.price}</Text>
            </View>

            {/* ── Thin card divider ────────────────────────────────── */}
            <View style={styles.cardDivider} />

            {/* ── Phone number input ───────────────────────────────── */}
            <View style={styles.inputBlock}>
              <Text style={styles.inputLabel}>M-Pesa Number</Text>

              {/* Input row: country code prefix + TextInput */}
              <View style={[styles.inputRow, loading && styles.inputDisabled]}>

                {/* +254 prefix — non-editable visual prefix */}
                <View style={styles.prefixBox}>
                  <Text style={styles.prefixFlag}>🇰🇪</Text>
                  <Text style={styles.prefixCode}>+254</Text>
                </View>

                {/* Vertical separator between prefix and input */}
                <View style={styles.inputSeparator} />

                {/* Actual phone number input */}
                <TextInput
                  placeholder="7XXXXXXXX"
                  placeholderTextColor="#AAB4C8"
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  keyboardType="phone-pad"
                  style={styles.inputField}
                  editable={!loading}    // Disabled while request is in-flight
                  maxLength={9}          // 9 digits after +254
                />
              </View>

              {/* Helper text below the input */}
              <Text style={styles.inputHint}>
                Enter the number registered with M-Pesa
              </Text>
            </View>

            {/* ── Pay button ───────────────────────────────────────── */}
            {/*
              Disabled and shows spinner while loading.
              Opacity reduced via primaryButtonDisabled when loading.
            */}
            <TouchableOpacity
              style={[styles.payBtn, loading && styles.payBtnDisabled]}
              onPress={initiatePayment}
              disabled={loading}
              activeOpacity={0.88}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <MaterialCommunityIcons name="cellphone-nfc" size={20} color="#FFF" />
                  <Text style={styles.payBtnText}>Pay KES {plan.price}</Text>
                </>
              )}
            </TouchableOpacity>

            {/* ── Cancel link ──────────────────────────────────────── */}
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              disabled={loading}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelText}>Cancel Transaction</Text>
            </TouchableOpacity>

          </Animated.View>

          {/* ── M-Pesa branding note ─────────────────────────────────── */}
          <Text style={styles.mpesaNote}>
            Secured by M-Pesa STK Push · Safaricom
          </Text>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  // ── Root ────────────────────────────────────────────────────────────────────

  safeArea: {
    flex: 1,
    // Navy fills the notch/status-bar region to match the hero areas
    backgroundColor: '#1A3C6E',
  },

  // ── Shared: decorative background circles ───────────────────────────────────

  bgCircle1: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255,255,255,0.04)',
    top: -80,
    right: -60,
  },
  bgCircle2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: 60,
    left: -40,
  },

  // ── Payment Form ─────────────────────────────────────────────────────────────

  formContainer: {
    flex: 1,
    backgroundColor: '#1A3C6E',
    paddingHorizontal: 20,
    justifyContent: 'center',
    overflow: 'hidden', // Clips background circles
  },

  backBtn: {
    // Frosted glass back button at top-left
    position: 'absolute',
    top: 16,
    left: 20,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },

  titleBlock: {
    marginBottom: 28,
    paddingTop: 30, // Clears the back button
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  screenSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 5,
  },

  // ── White payment card ───────────────────────────────────────────────────────

  card: {
    backgroundColor: '#FFF',
    borderRadius: 28,
    padding: 24,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },

  // ── Plan summary ─────────────────────────────────────────────────────────────

  planSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  planTierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EBF0FA',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  planTierText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1A3C6E',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F4F6FB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  durationText: {
    fontSize: 12,
    color: '#555',
    fontWeight: '600',
  },

  // ── Price display ─────────────────────────────────────────────────────────────

  priceRow: {
    marginBottom: 20,
  },
  priceLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 36,
    fontWeight: '800',
    color: '#2e7d32',   // Green for money amount
    letterSpacing: -0.5,
  },

  cardDivider: {
    height: 1,
    backgroundColor: '#EEF1F8',
    marginBottom: 20,
  },

  // ── Phone input ───────────────────────────────────────────────────────────────

  inputBlock: {
    marginBottom: 22,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1A2E',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F6FB',
    borderRadius: 16,
    height: 56,
    borderWidth: 1.5,
    borderColor: '#DDE3F0',
    overflow: 'hidden',
  },
  inputDisabled: {
    opacity: 0.6,   // Visual feedback when the field is not editable
  },
  prefixBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
  },
  prefixFlag: {
    fontSize: 18,
  },
  prefixCode: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A3C6E',
  },
  inputSeparator: {
    width: 1,
    height: 28,
    backgroundColor: '#DDE3F0',
    marginRight: 2,
  },
  inputField: {
    flex: 1,
    fontSize: 16,
    color: '#1A1A2E',
    paddingHorizontal: 12,
    fontWeight: '600',
  },
  inputHint: {
    fontSize: 11,
    color: '#AAB4C8',
    marginTop: 6,
    marginLeft: 2,
  },

  // ── Pay button ────────────────────────────────────────────────────────────────

  payBtn: {
    height: 56,
    backgroundColor: '#1A3C6E',   // Navy primary — consistent with rest of app
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  payBtnDisabled: {
    opacity: 0.6,
  },
  payBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  // ── Cancel text link ──────────────────────────────────────────────────────────

  cancelText: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: '#AAB4C8',
    paddingVertical: 4,
  },

  // ── M-Pesa note ───────────────────────────────────────────────────────────────

  mpesaNote: {
    textAlign: 'center',
    fontSize: 11,
    color: 'rgba(255,255,255,0.35)',
    marginTop: 20,
    letterSpacing: 0.3,
  },

  // ── Processing screen ─────────────────────────────────────────────────────────

  processingContainer: {
    flex: 1,
    backgroundColor: '#1A3C6E',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    overflow: 'hidden',
  },

  processingCard: {
    backgroundColor: '#FFF',
    width: '100%',
    borderRadius: 28,
    padding: 28,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },

  // Outer pulsing ring — the Animated.View that scales
  spinnerRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(46,125,50,0.12)',  // Translucent green outer ring
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },
  // Inner solid circle that holds the ActivityIndicator
  spinnerInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },

  processingTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 6,
  },
  processingAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#2e7d32',
    marginBottom: 20,
  },

  processingDivider: {
    height: 1,
    backgroundColor: '#EEF1F8',
    width: '100%',
    marginBottom: 20,
  },

  // ── Phone row inside processing card ─────────────────────────────────────────

  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    backgroundColor: '#F4F6FB',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  phoneIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EBF0FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  phoneLabel: {
    fontSize: 11,
    color: '#999',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  phoneNumber: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#EBF0FA',
    borderRadius: 14,
    padding: 14,
    marginBottom: 22,
    width: '100%',
  },
  hintText: {
    flex: 1,
    fontSize: 12,
    color: '#1A3C6E',
    lineHeight: 18,
    fontWeight: '500',
  },

  cancelBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#DDE3F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#888',
  },
});

export default VerificationScreen;