import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  TouchableOpacity,
  Dimensions,
  Switch,
  StatusBar,
  Animated,       // Drives the slide-up sheet animation
  Platform,
  KeyboardAvoidingView,  // Keeps inputs above keyboard on iOS
} from 'react-native';
import {
  Text,
  ActivityIndicator,
  Avatar,
  TextInput,
  Snackbar,
  Portal,
  Modal,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context'; // Notch-aware
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import apiClient from '../../api/client';

const { width, height } = Dimensions.get('window');

const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
    {/* Left icon pill */}
    <View style={styles.infoIconBox}>
      <MaterialCommunityIcons name={icon} size={18} color="#1A3C6E" />
    </View>
    <View style={styles.infoTextBlock}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '—'}</Text>
    </View>
  </View>
);

const SectionCard = ({ title, children }) => (
  <View style={styles.sectionCard}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionDivider} />
    {children}
  </View>
);

const ProfileScreen = () => {
  // ── Context ────────────────────────────────────────────────────────────────
  const { logout, setUser } = useContext(AuthContext);
  const navigation = useNavigation();

  // ── Profile State ──────────────────────────────────────────────────────────
  const [profile, setProfile]   = useState(null);
  const [loading, setLoading]   = useState(true);

  // ── Edit Sheet State ───────────────────────────────────────────────────────
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [updating, setUpdating] = useState(false);

  // ── Form Fields (mirroring original state exactly) ─────────────────────────
  const [firstName,       setFirstName]       = useState('');
  const [lastName,        setLastName]        = useState('');
  const [bio,             setBio]             = useState('');
  const [locationName,    setLocationName]    = useState('');
  const [avatarUri,       setAvatarUri]       = useState(null);
  const [headline,        setHeadline]        = useState('');
  const [description,     setDescription]     = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [hourlyRate,      setHourlyRate]      = useState('');
  const [isAvailable,     setIsAvailable]     = useState(true);

  // ── Snackbar ───────────────────────────────────────────────────────────────
  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });

  // ── Entrance animation: fade + slide up ───────────────────────────────────
  // Starts invisible and 30px below, animates to full opacity + natural position
  const fadeAnim      = useRef(new Animated.Value(0)).current;
  const slideAnim     = useRef(new Animated.Value(30)).current;

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchProfile();
  }, []);

  // ── Data Fetch ─────────────────────────────────────────────────────────────
  // Unchanged from original — GET /api/auth/profile/
  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/api/auth/profile/');
      setProfile(res.data);

      // Trigger entrance animation after data arrives
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]).start();

    } catch {
      setSnackbar({ visible: true, message: 'Failed to load profile.' });
    } finally {
      setLoading(false);
    }
  };

  // ── Open Edit Mode ─────────────────────────────────────────────────────────
  // Pre-fills all form fields from current profile data, then opens the sheet
  const openEditMode = () => {
    if (!profile) return;
    setFirstName(profile.first_name || '');
    setLastName(profile.last_name || '');
    setBio(profile.profile?.bio || '');
    setLocationName(profile.profile?.location_name || '');
    setAvatarUri(profile.profile?.avatar || null);

    if (profile.user_type === 'PROVIDER' && profile.provider_profile) {
      setHeadline(profile.provider_profile.headline || '');
      setDescription(profile.provider_profile.description || '');
      setExperienceYears(profile.provider_profile.experience_years?.toString() || '');
      setHourlyRate(profile.provider_profile.hourly_rate?.toString() || '');
      setIsAvailable(profile.provider_profile.is_available ?? true);
    }

    setEditModalVisible(true);
  };

  // ── Image Picker ───────────────────────────────────────────────────────────
  // Requests gallery permission then launches image picker; sets avatarUri on success
  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setSnackbar({ visible: true, message: 'Photo permission required.' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  // ── Handle Update ──────────────────────────────────────────────────────────
  // Builds FormData (including file upload if avatar changed), PATCHes the API
  const handleUpdateProfile = async () => {
    try {
      setUpdating(true);
      const formData = new FormData();
      formData.append('first_name', firstName);
      formData.append('last_name',  lastName);
      formData.append('bio',        bio);
      formData.append('location_name', locationName);

      // Only append avatar file if user picked a new local file
      if (avatarUri && avatarUri !== profile.profile?.avatar && avatarUri.startsWith('file')) {
        const ext = avatarUri.split('.').pop();
        formData.append('avatar', {
          uri:  avatarUri,
          name: `avatar.${ext}`,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        });
      }

      if (profile.user_type === 'PROVIDER') {
        formData.append('headline',        headline);
        formData.append('description',     description);
        formData.append('experience_years', experienceYears);
        formData.append('hourly_rate',     hourlyRate);
        formData.append('is_available',    isAvailable);
      }

      const res = await apiClient.patch('/api/auth/profile/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setProfile(res.data);
      setUser?.(res.data);  // Update global AuthContext so header/greeting reflects changes
      setSnackbar({ visible: true, message: 'Profile updated successfully.' });
      setEditModalVisible(false);
    } catch {
      setSnackbar({ visible: true, message: 'Failed to update profile.' });
    } finally {
      setUpdating(false);
    }
  };

  // ── Get Verified ───────────────────────────────────────────────────────────
  // Navigates to the plan selection screen inside the Home stack
  const handleGetVerified = () => {
    navigation.navigate('Home', { screen: 'PlanSelection' });
  };

  // ── Loading Screen ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#1A3C6E" />
        <Text style={styles.loaderText}>Loading your profile...</Text>
      </View>
    );
  }

  // ── Derived helpers ────────────────────────────────────────────────────────
  const displayName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || profile?.username;
  const initials    = profile?.username?.slice(0, 2).toUpperCase() || 'ME';
  const isProvider  = profile?.user_type === 'PROVIDER';

  // ══════════════════════════════════════════════════════════════════════════
  return (
    // SafeAreaView from react-native-safe-area-context respects the notch correctly
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3C6E" />

      {/* Animated wrapper gives the whole screen a fade + slide-up entrance */}
      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >

          {/* ── HERO HEADER ─────────────────────────────────────────────── */}
          {/* Deep navy panel; holds avatar, name, badges, and logout icon */}
          <View style={styles.heroBanner}>

            {/* Decorative background circles for visual depth */}
            <View style={styles.heroCircle1} />
            <View style={styles.heroCircle2} />

            {/* Top row: screen title + logout button */}
            <View style={styles.bannerTopRow}>
              <Text style={styles.bannerTitle}>My Profile</Text>
              {/* Logout — calls AuthContext.logout, navigating to auth stack */}
              <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
                <MaterialCommunityIcons name="logout-variant" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>

            {/* Avatar — tappable to open edit mode for quick avatar change */}
            <TouchableOpacity style={styles.avatarWrapper} onPress={openEditMode} activeOpacity={0.85}>
              {profile?.profile?.avatar ? (
                <Avatar.Image size={96} source={{ uri: profile.profile.avatar }} />
              ) : (
                <Avatar.Text
                  size={96}
                  label={initials}
                  style={styles.avatarFallback}
                  labelStyle={styles.avatarLabel}
                />
              )}
              {/* Small camera badge on the avatar signals it's tappable */}
              <View style={styles.cameraBadge}>
                <MaterialCommunityIcons name="camera" size={13} color="#FFF" />
              </View>
            </TouchableOpacity>

            {/* Full name */}
            <Text style={styles.heroName}>{displayName}</Text>
            {/* Username handle */}
            <Text style={styles.heroUsername}>@{profile?.username}</Text>

            {/* ── Role + Verified badges ────────────────────────────────── */}
            <View style={styles.badgesRow}>

              {/* User type badge (CUSTOMER / PROVIDER) */}
              <View style={styles.roleBadge}>
                <MaterialCommunityIcons
                  name={isProvider ? 'briefcase-outline' : 'account-outline'}
                  size={12}
                  color="#1A3C6E"
                />
                <Text style={styles.roleText}>{profile?.user_type}</Text>
              </View>

              {/* Verified tick badge — shown only when profile.is_verified is true */}
              {profile?.is_verified && (
                <View style={styles.verifiedBadge}>
                  <MaterialCommunityIcons name="check-decagram" size={12} color="#FFF" />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              )}

              {/* "Get Verified" CTA — shown only when NOT verified */}
              {!profile?.is_verified && (
                <TouchableOpacity onPress={handleGetVerified} activeOpacity={0.8}>
                  <View style={styles.getVerifiedBadge}>
                    <MaterialCommunityIcons name="shield-star-outline" size={12} color="#2e7d32" />
                    <Text style={styles.getVerifiedText}>Get Verified</Text>
                  </View>
                </TouchableOpacity>
              )}

            </View>
          </View>

          {/* ── ACCOUNT INFO CARD ────────────────────────────────────────── */}
          <SectionCard title="Account Info">
            <InfoRow icon="email-outline"     label="Email"    value={profile?.email} />
            <InfoRow icon="map-marker-outline" label="Location" value={profile?.profile?.location_name} />
          </SectionCard>

          {/* ── ABOUT CARD ───────────────────────────────────────────────── */}
          <SectionCard title="About Me">
            <Text style={styles.bioText}>
              {profile?.profile?.bio || 'No bio yet. Tap Edit Profile to add one.'}
            </Text>
          </SectionCard>

          {/* ── PROVIDER DETAILS CARD ─────────────────────────────────────
              Only rendered when the user is a PROVIDER and has a provider_profile */}
          {isProvider && profile?.provider_profile && (
            <SectionCard title="Provider Details">
              <InfoRow icon="format-title"     label="Headline"    value={profile.provider_profile.headline} />
              <InfoRow icon="clock-outline"    label="Experience"  value={profile.provider_profile.experience_years ? `${profile.provider_profile.experience_years} yrs` : null} />
              <InfoRow icon="currency-usd"     label="Hourly Rate" value={profile.provider_profile.hourly_rate ? `KES ${profile.provider_profile.hourly_rate}` : null} />

              {/* Availability indicator row */}
              <View style={styles.availabilityRow}>
                <View style={styles.infoIconBox}>
                  <MaterialCommunityIcons name="check-circle-outline" size={18} color="#1A3C6E" />
                </View>
                <View style={styles.infoTextBlock}>
                  <Text style={styles.infoLabel}>Availability</Text>
                  <View style={[
                    styles.availPill,
                    { backgroundColor: profile.provider_profile.is_available ? '#E8F5E9' : '#FDECEA' }
                  ]}>
                    <Text style={[
                      styles.availPillText,
                      { color: profile.provider_profile.is_available ? '#2e7d32' : '#c62828' }
                    ]}>
                      {profile.provider_profile.is_available ? 'Available for hire' : 'Not available'}
                    </Text>
                  </View>
                </View>
              </View>
            </SectionCard>
          )}

          {/* ── EDIT PROFILE BUTTON ──────────────────────────────────────── */}
          <TouchableOpacity style={styles.editBtn} onPress={openEditMode} activeOpacity={0.85}>
            <MaterialCommunityIcons name="pencil-outline" size={18} color="#FFF" />
            <Text style={styles.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>

          {/* Bottom breathing room above snackbar */}
          <View style={{ height: 30 }} />

        </ScrollView>
      </Animated.View>

      {/* ── EDIT MODAL (bottom sheet style) ─────────────────────────────── */}
      {/*
        Uses react-native-paper Portal so it renders above everything,
        including the tab bar. contentContainerStyle places it at the
        bottom of the screen for a bottom-sheet feel.
      */}
      <Portal>
        <Modal
          visible={isEditModalVisible}
          onDismiss={() => setEditModalVisible(false)}
          contentContainerStyle={styles.modalSheet}
        >
          {/* KeyboardAvoidingView pushes the sheet up when keyboard appears (iOS) */}
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

              {/* Sheet handle bar — visual affordance that it slides */}
              <View style={styles.sheetHandle} />

              {/* Sheet header row: title + close button */}
              <View style={styles.sheetHeaderRow}>
                <Text style={styles.sheetTitle}>Edit Profile</Text>
                <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                  <MaterialCommunityIcons name="close" size={22} color="#555" />
                </TouchableOpacity>
              </View>

              {/* ── Avatar picker ──────────────────────────────────────── */}
              {/* Tapping the avatar opens the image library */}
              <TouchableOpacity onPress={pickImage} style={styles.editAvatarWrap} activeOpacity={0.8}>
                {avatarUri ? (
                  <Avatar.Image size={80} source={{ uri: avatarUri }} />
                ) : (
                  <Avatar.Text size={80} label={initials} style={styles.avatarFallback} labelStyle={styles.avatarLabel} />
                )}
                {/* Camera overlay tells the user the avatar is tappable */}
                <View style={styles.editCameraOverlay}>
                  <MaterialCommunityIcons name="camera" size={16} color="#FFF" />
                </View>
                <Text style={styles.changePhotoText}>Change Photo</Text>
              </TouchableOpacity>

              {/* ── Basic info inputs ─────────────────────────────────── */}
              <TextInput label="First Name"  value={firstName}    onChangeText={setFirstName}    mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
              <TextInput label="Last Name"   value={lastName}     onChangeText={setLastName}     mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
              <TextInput label="Location"    value={locationName} onChangeText={setLocationName} mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
              <TextInput label="Bio"         value={bio}          onChangeText={setBio}          mode="outlined" multiline numberOfLines={3} style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />

              {/* ── Provider-only fields ──────────────────────────────── */}
              {/* Rendered conditionally — only visible when user is a PROVIDER */}
              {profile?.user_type === 'PROVIDER' && (
                <>
                  {/* Thin labelled divider to visually group provider fields */}
                  <View style={styles.providerDividerRow}>
                    <View style={styles.providerDividerLine} />
                    <Text style={styles.providerDividerLabel}>Provider Info</Text>
                    <View style={styles.providerDividerLine} />
                  </View>

                  <TextInput label="Headline"        value={headline}        onChangeText={setHeadline}        mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
                  <TextInput label="Description"     value={description}     onChangeText={setDescription}     mode="outlined" multiline numberOfLines={3} style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
                  <TextInput label="Experience (yrs)" value={experienceYears} onChangeText={setExperienceYears} keyboardType="numeric" mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
                  <TextInput label="Hourly Rate (KES)" value={hourlyRate}     onChangeText={setHourlyRate}      keyboardType="numeric" mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />

                  {/* Availability toggle row */}
                  <View style={styles.switchRow}>
                    <View>
                      <Text style={styles.switchLabel}>Available for hire</Text>
                      <Text style={styles.switchSub}>Customers can book you</Text>
                    </View>
                    {/* Switch value and handler unchanged from original */}
                    <Switch
                      value={isAvailable}
                      onValueChange={setIsAvailable}
                      trackColor={{ true: '#1A3C6E', false: '#CCC' }}
                      thumbColor={isAvailable ? '#F5A623' : '#FFF'}
                    />
                  </View>
                </>
              )}

              {/* ── Save button ───────────────────────────────────────── */}
              {/* Shows spinner while update API call is in progress */}
              <TouchableOpacity
                style={[styles.saveBtn, updating && { opacity: 0.7 }]}
                onPress={handleUpdateProfile}
                disabled={updating}
                activeOpacity={0.85}
              >
                {updating
                  ? <ActivityIndicator size="small" color="#FFF" />
                  : <>
                      <MaterialCommunityIcons name="content-save-outline" size={18} color="#FFF" />
                      <Text style={styles.saveBtnText}>Save Changes</Text>
                    </>
                }
              </TouchableOpacity>

              <View style={{ height: 30 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      </Portal>

      {/* ── Snackbar ──────────────────────────────────────────────────────── */}
      {/* Success or error feedback after fetch / update actions */}
      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ visible: false, message: '' })}
        duration={3000}
        style={styles.snackbar}
      >
        {snackbar.message}
      </Snackbar>

    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    // Navy top matches hero banner so the safe-area region above the status bar
    // doesn't show a white strip on tall phones with notches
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
    marginTop: 6,
  },

  scrollContent: {
    // Page background is soft off-white
    backgroundColor: '#F4F6FB',
    paddingBottom: 30,
  },

  // ── Hero Banner ─────────────────────────────────────────────────────────────

  heroBanner: {
    backgroundColor: '#1A3C6E',
    paddingBottom: 36,   // Extra bottom so the card below it overlaps
    alignItems: 'center',
    overflow: 'hidden',  // Clips decorative circles
    paddingTop: 10,
  },

  // Purely decorative circles that give the banner depth
  heroCircle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -60,
    right: -40,
  },
  heroCircle2: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -20,
    left: 20,
  },

  bannerTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
    zIndex: 10,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: 0.3,
  },
  logoutBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)', // Frosted glass
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarWrapper: {
    position: 'relative',
    marginBottom: 12,
    zIndex: 10,
  },
  avatarFallback: {
    backgroundColor: '#2D5FA6', // Lighter navy for avatar fallback
  },
  avatarLabel: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFF',
  },
  cameraBadge: {
    // Small camera badge on the bottom-right of the avatar
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#F5A623', // Gold accent
    borderRadius: 10,
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#1A3C6E',
  },

  heroName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.3,
    marginBottom: 3,
    zIndex: 10,
  },
  heroUsername: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 14,
    zIndex: 10,
  },

  // ── Badges Row ──────────────────────────────────────────────────────────────

  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EBF0FA',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1A3C6E',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1A3C6E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFF',
  },
  getVerifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  getVerifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2e7d32',
  },

  // ── Section Cards ────────────────────────────────────────────────────────────

  sectionCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 20,
    padding: 18,
    elevation: 3,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1A3C6E',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#EEF1F8',
    marginBottom: 14,
  },

  // ── InfoRow ──────────────────────────────────────────────────────────────────

  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  infoIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EBF0FA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoTextBlock: {
    flex: 1,
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 11,
    color: '#999',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A2E',
  },

  bioText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
  },

  // ── Availability pill (Provider card) ────────────────────────────────────────

  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  availPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    marginTop: 2,
  },
  availPillText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // ── Edit Profile Button ───────────────────────────────────────────────────────

  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 22,
    paddingVertical: 15,
    borderRadius: 16,
    backgroundColor: '#1A3C6E',
    elevation: 4,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  editBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  // ── Edit Modal (bottom sheet) ─────────────────────────────────────────────────

  modalSheet: {
    backgroundColor: '#FFF',
    // Positioned at the bottom of the screen, full width, tall enough for content
    marginHorizontal: 0,
    marginBottom: 0,
    marginTop: 'auto',   // Pushes the sheet to the bottom
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: height * 0.92, // Never taller than 92% of screen
  },
  sheetHandle: {
    // Visual drag handle at the top of the sheet
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DDE3F0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A1A2E',
  },

  // ── Avatar edit section ───────────────────────────────────────────────────────

  editAvatarWrap: {
    alignItems: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  editCameraOverlay: {
    // Semi-transparent overlay directly on the avatar
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',  // Will be centred by the parent alignItems: center
    right: 0,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -40,
  },
  changePhotoText: {
    marginTop: 8,
    fontSize: 13,
    color: '#1A3C6E',
    fontWeight: '600',
  },

  // ── Form Inputs ───────────────────────────────────────────────────────────────

  input: {
    marginBottom: 14,
    backgroundColor: '#FFF',
    fontSize: 14,
  },

  // ── Provider section divider ──────────────────────────────────────────────────

  providerDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  providerDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#EEF1F8',
  },
  providerDividerLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1A3C6E',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  // ── Availability switch row ───────────────────────────────────────────────────

  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F4F6FB',
    padding: 14,
    borderRadius: 14,
    marginBottom: 14,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  switchSub: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },

  // ── Save button ───────────────────────────────────────────────────────────────

  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
    backgroundColor: '#1A3C6E',
    marginTop: 6,
    elevation: 4,
    shadowColor: '#1A3C6E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  // ── Snackbar ──────────────────────────────────────────────────────────────────

  snackbar: {
    backgroundColor: '#1A3C6E', // Brand-coloured snackbar instead of default grey
    borderRadius: 12,
    marginBottom: 12,
    marginHorizontal: 16,
  },
});

export default ProfileScreen;