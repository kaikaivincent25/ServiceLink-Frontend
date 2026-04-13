import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  TouchableOpacity,
  Dimensions,
  Switch,
  StatusBar,
  Animated,
  Platform,
  KeyboardAvoidingView,
  Alert,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import apiClient from '../../api/client';

const { width, height } = Dimensions.get('window');

// ─── Small reusable components ────────────────────────────────────────────────

const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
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

// Maps the backend verification_status value to a visual config
const VERIFICATION_STATUS_CONFIG = {
  APPROVED: {
    label: 'Verified',
    icon: 'check-decagram',
    bg: '#E8F5E9',
    color: '#2e7d32',
    borderColor: '#A5D6A7',
  },
  PENDING: {
    label: 'Under Review',
    icon: 'clock-outline',
    bg: '#FFF8E1',
    color: '#F57F17',
    borderColor: '#FFE082',
  },
  REJECTED: {
    label: 'Document Rejected',
    icon: 'alert-circle-outline',
    bg: '#FDECEA',
    color: '#C62828',
    borderColor: '#EF9A9A',
  },
  NONE: {
    label: 'Not Verified',
    icon: 'shield-off-outline',
    bg: '#F4F6FB',
    color: '#888',
    borderColor: '#DDE3F0',
  },
};

// ─── Verification Status Banner (shown on profile view) ───────────────────────
const VerificationBanner = ({ providerProfile, onUploadPress, onPayPress }) => {
  const hasDoc = !!providerProfile?.verification_document;
  const status = providerProfile?.verification_status || 'NONE';
  const cfg = VERIFICATION_STATUS_CONFIG[status] || VERIFICATION_STATUS_CONFIG.NONE;

  return (
    <View style={[styles.verifBanner, { backgroundColor: cfg.bg, borderColor: cfg.borderColor }]}>
      <View style={styles.verifBannerLeft}>
        <View style={[styles.verifIconBox, { backgroundColor: cfg.color + '22' }]}>
          <MaterialCommunityIcons name={cfg.icon} size={20} color={cfg.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.verifBannerTitle, { color: cfg.color }]}>{cfg.label}</Text>
          {status === 'REJECTED' && providerProfile?.verification_note ? (
            <Text style={styles.verifBannerSub} numberOfLines={2}>
              Reason: {providerProfile.verification_note}
            </Text>
          ) : status === 'PENDING' ? (
            <Text style={styles.verifBannerSub}>
              Document submitted — our team is reviewing it.
            </Text>
          ) : status === 'NONE' || status === 'REJECTED' ? (
            <Text style={styles.verifBannerSub}>
              Upload a certificate or ID to get verified.
            </Text>
          ) : (
            <Text style={styles.verifBannerSub}>Your account is fully verified.</Text>
          )}
        </View>
      </View>

      {/* Action buttons depending on state */}
      {(status === 'NONE' || status === 'REJECTED') && (
        <TouchableOpacity
          style={[styles.verifActionBtn, { backgroundColor: cfg.color }]}
          onPress={onUploadPress}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="upload-outline" size={14} color="#FFF" />
          <Text style={styles.verifActionBtnText}>Upload Doc</Text>
        </TouchableOpacity>
      )}

      {/* After document uploaded but not yet paid → show Get Verified CTA */}
      {status === 'PENDING' && (
        <TouchableOpacity
          style={[styles.verifActionBtn, { backgroundColor: '#1A3C6E' }]}
          onPress={onPayPress}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="shield-star-outline" size={14} color="#FFF" />
          <Text style={styles.verifActionBtnText}>Get Verified</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ─── Document Upload Card (inside edit sheet) ─────────────────────────────────
const DocumentUploadCard = ({ docUri, docName, onPick, verificationStatus }) => {
  const hasExisting = !!docUri && !docName; // docName only set for freshly picked local files
  const hasPicked = !!docName;

  return (
    <View style={styles.docCard}>
      {/* Section label */}
      <View style={styles.docCardHeader}>
        <MaterialCommunityIcons name="file-certificate-outline" size={18} color="#1A3C6E" />
        <Text style={styles.docCardTitle}>Verification Document</Text>
        {verificationStatus === 'APPROVED' && (
          <View style={styles.docApprovedPill}>
            <MaterialCommunityIcons name="check" size={11} color="#2e7d32" />
            <Text style={styles.docApprovedPillText}>Approved</Text>
          </View>
        )}
      </View>

      <Text style={styles.docCardSub}>
        Upload a clear photo or PDF of your professional certificate, qualification, or government ID.
      </Text>

      {/* Accepted formats note */}
      <View style={styles.docFormatsRow}>
        {['PDF', 'JPG', 'PNG'].map((fmt) => (
          <View key={fmt} style={styles.docFormatPill}>
            <Text style={styles.docFormatText}>{fmt}</Text>
          </View>
        ))}
        <Text style={styles.docFormatNote}>  Max 5 MB</Text>
      </View>

      {/* Upload zone */}
      <TouchableOpacity
        style={[
          styles.docUploadZone,
          hasPicked && styles.docUploadZoneFilled,
          hasExisting && !hasPicked && styles.docUploadZoneExisting,
        ]}
        onPress={onPick}
        activeOpacity={0.8}
      >
        {hasPicked ? (
          // Freshly picked file
          <>
            <View style={styles.docUploadedRow}>
              <MaterialCommunityIcons name="file-check-outline" size={28} color="#1A3C6E" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.docPickedName} numberOfLines={1}>{docName}</Text>
                <Text style={styles.docPickedSub}>Tap to change</Text>
              </View>
              <MaterialCommunityIcons name="swap-horizontal" size={18} color="#1A3C6E" />
            </View>
          </>
        ) : hasExisting ? (
          // Already has a document on server
          <>
            <View style={styles.docUploadedRow}>
              <MaterialCommunityIcons name="file-check" size={28} color="#2e7d32" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.docPickedName, { color: '#2e7d32' }]}>Document on file</Text>
                <Text style={styles.docPickedSub}>Tap to replace with a new file</Text>
              </View>
              <MaterialCommunityIcons name="swap-horizontal" size={18} color="#2e7d32" />
            </View>
          </>
        ) : (
          // Empty state
          <>
            <View style={styles.docUploadIconCircle}>
              <MaterialCommunityIcons name="upload-outline" size={26} color="#1A3C6E" />
            </View>
            <Text style={styles.docUploadZoneText}>Tap to select a file</Text>
            <Text style={styles.docUploadZoneSub}>PDF, JPG or PNG</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Disclaimer */}
      <View style={styles.docDisclaimer}>
        <MaterialCommunityIcons name="lock-outline" size={13} color="#999" />
        <Text style={styles.docDisclaimerText}>
          Your document is stored securely and only reviewed by our verification team.
        </Text>
      </View>
    </View>
  );
};


// ═════════════════════════════════════════════════════════════════════════════
//  MAIN SCREEN
// ═════════════════════════════════════════════════════════════════════════════
const ProfileScreen = () => {
  const { logout, setUser } = useContext(AuthContext);
  const navigation = useNavigation();

  // ── Profile state ──────────────────────────────────────────────────────────
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Edit sheet state ───────────────────────────────────────────────────────
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [updating, setUpdating]                   = useState(false);

  // ── Basic profile fields ───────────────────────────────────────────────────
  const [firstName,       setFirstName]       = useState('');
  const [lastName,        setLastName]        = useState('');
  const [bio,             setBio]             = useState('');
  const [locationName,    setLocationName]    = useState('');
  const [avatarUri,       setAvatarUri]       = useState(null);

  // ── Provider fields ────────────────────────────────────────────────────────
  const [headline,        setHeadline]        = useState('');
  const [description,     setDescription]     = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [hourlyRate,      setHourlyRate]      = useState('');
  const [isAvailable,     setIsAvailable]     = useState(true);

  // ── Verification document state ────────────────────────────────────────────
  const [docUri,  setDocUri]  = useState(null); // local file URI after picking
  const [docName, setDocName] = useState(null); // display name of picked file
  const [docMime, setDocMime] = useState(null); // mime type

  // ── Feedback ───────────────────────────────────────────────────────────────
  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });

  // ── Entrance animation ─────────────────────────────────────────────────────
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => { fetchProfile(); }, []);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/api/auth/profile/');
      setProfile(res.data);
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

  // ── Open edit sheet ────────────────────────────────────────────────────────
  const openEditMode = () => {
    if (!profile) return;
    setFirstName(profile.first_name || '');
    setLastName(profile.last_name || '');
    setBio(profile.profile?.bio || '');
    setLocationName(profile.profile?.location_name || '');
    setAvatarUri(profile.profile?.avatar || null);

    // Reset document pick state — user must re-pick if they want to change
    setDocUri(null);
    setDocName(null);
    setDocMime(null);

    if (profile.user_type === 'PROVIDER' && profile.provider_profile) {
      setHeadline(profile.provider_profile.headline || '');
      setDescription(profile.provider_profile.description || '');
      setExperienceYears(profile.provider_profile.experience_years?.toString() || '');
      setHourlyRate(profile.provider_profile.hourly_rate?.toString() || '');
      setIsAvailable(profile.provider_profile.is_available ?? true);
    }

    setEditModalVisible(true);
  };

  // ── Image picker ───────────────────────────────────────────────────────────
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

  // ── Verification document picker ───────────────────────────────────────────
  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      // Size guard — 5 MB
      if (asset.size && asset.size > 5 * 1024 * 1024) {
        Alert.alert('File too large', 'Please choose a file under 5 MB.');
        return;
      }

      setDocUri(asset.uri);
      setDocName(asset.name);
      setDocMime(asset.mimeType || 'application/octet-stream');
    } catch {
      setSnackbar({ visible: true, message: 'Could not open document picker.' });
    }
  };

  // ── Handle update ──────────────────────────────────────────────────────────
  const handleUpdateProfile = async () => {
    try {
      setUpdating(true);
      const formData = new FormData();
      formData.append('first_name',    firstName);
      formData.append('last_name',     lastName);
      formData.append('bio',           bio);
      formData.append('location_name', locationName);

      if (avatarUri && avatarUri !== profile.profile?.avatar && avatarUri.startsWith('file')) {
        const ext = avatarUri.split('.').pop();
        formData.append('avatar', {
          uri:  avatarUri,
          name: `avatar.${ext}`,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        });
      }

      if (profile.user_type === 'PROVIDER') {
        formData.append('headline',         headline);
        formData.append('description',      description);
        formData.append('experience_years', experienceYears);
        formData.append('hourly_rate',      hourlyRate);
        formData.append('is_available',     isAvailable);

        // Append verification document only if user picked a new file
        if (docUri && docName) {
          formData.append('verification_document', {
            uri:  docUri,
            name: docName,
            type: docMime,
          });
        }
      }

      const res = await apiClient.patch('/api/auth/profile/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setProfile(res.data);
      setUser?.(res.data);
      setEditModalVisible(false);

      // If a document was uploaded, prompt user to proceed to verification payment
      if (docUri && docName && profile.user_type === 'PROVIDER') {
        setSnackbar({ visible: true, message: 'Document uploaded! Proceed to get verified.' });
        setTimeout(() => navigateToVerification(), 1500);
      } else {
        setSnackbar({ visible: true, message: 'Profile updated successfully.' });
      }
    } catch {
      setSnackbar({ visible: true, message: 'Failed to update profile.' });
    } finally {
      setUpdating(false);
    }
  };

  // ── Navigate to verification/payment ──────────────────────────────────────
  const navigateToVerification = () => {
    navigation.navigate('Home', { screen: 'PlanSelection' });
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#1A3C6E" />
        <Text style={styles.loaderText}>Loading your profile...</Text>
      </View>
    );
  }

  // ── Derived ────────────────────────────────────────────────────────────────
  const displayName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || profile?.username;
  const initials    = profile?.username?.slice(0, 2).toUpperCase() || 'ME';
  const isProvider  = profile?.user_type === 'PROVIDER';
  const verStatus   = profile?.provider_profile?.verification_status || 'NONE';

  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3C6E" />

      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

          {/* ── HERO BANNER ───────────────────────────────────────────────── */}
          <View style={styles.heroBanner}>
            <View style={styles.heroCircle1} />
            <View style={styles.heroCircle2} />

            <View style={styles.bannerTopRow}>
              <Text style={styles.bannerTitle}>My Profile</Text>
              <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.7}>
                <MaterialCommunityIcons name="logout-variant" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.avatarWrapper} onPress={openEditMode} activeOpacity={0.85}>
              {profile?.profile?.avatar ? (
                <Avatar.Image size={96} source={{ uri: profile.profile.avatar }} />
              ) : (
                <Avatar.Text size={96} label={initials} style={styles.avatarFallback} labelStyle={styles.avatarLabel} />
              )}
              <View style={styles.cameraBadge}>
                <MaterialCommunityIcons name="camera" size={13} color="#FFF" />
              </View>
            </TouchableOpacity>

            <Text style={styles.heroName}>{displayName}</Text>
            <Text style={styles.heroUsername}>@{profile?.username}</Text>

            <View style={styles.badgesRow}>
              <View style={styles.roleBadge}>
                <MaterialCommunityIcons
                  name={isProvider ? 'briefcase-outline' : 'account-outline'}
                  size={12} color="#1A3C6E"
                />
                <Text style={styles.roleText}>{profile?.user_type}</Text>
              </View>

              {/* Verified tick — from is_verified on the User model */}
              {profile?.is_verified && (
                <View style={styles.verifiedBadge}>
                  <MaterialCommunityIcons name="check-decagram" size={12} color="#FFF" />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              )}
            </View>
          </View>

          {/* ── VERIFICATION BANNER (providers only) ──────────────────────── */}
          {isProvider && (
            <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
              <VerificationBanner
                providerProfile={profile?.provider_profile}
                onUploadPress={openEditMode}   // Opens edit sheet so they can upload
                onPayPress={navigateToVerification}
              />
            </View>
          )}

          {/* ── ACCOUNT INFO ──────────────────────────────────────────────── */}
          <SectionCard title="Account Info">
            <InfoRow icon="email-outline"      label="Email"    value={profile?.email} />
            <InfoRow icon="map-marker-outline"  label="Location" value={profile?.profile?.location_name} />
          </SectionCard>

          {/* ── ABOUT ─────────────────────────────────────────────────────── */}
          <SectionCard title="About Me">
            <Text style={styles.bioText}>
              {profile?.profile?.bio || 'No bio yet. Tap Edit Profile to add one.'}
            </Text>
          </SectionCard>

          {/* ── PROVIDER DETAILS ──────────────────────────────────────────── */}
          {isProvider && profile?.provider_profile && (
            <SectionCard title="Provider Details">
              <InfoRow icon="format-title"  label="Headline"    value={profile.provider_profile.headline} />
              <InfoRow icon="clock-outline" label="Experience"  value={profile.provider_profile.experience_years ? `${profile.provider_profile.experience_years} yrs` : null} />
              <InfoRow icon="currency-usd"  label="Hourly Rate" value={profile.provider_profile.hourly_rate ? `KES ${profile.provider_profile.hourly_rate}` : null} />

              {/* Availability pill */}
              <View style={styles.availabilityRow}>
                <View style={styles.infoIconBox}>
                  <MaterialCommunityIcons name="check-circle-outline" size={18} color="#1A3C6E" />
                </View>
                <View style={styles.infoTextBlock}>
                  <Text style={styles.infoLabel}>Availability</Text>
                  <View style={[styles.availPill, { backgroundColor: profile.provider_profile.is_available ? '#E8F5E9' : '#FDECEA' }]}>
                    <Text style={[styles.availPillText, { color: profile.provider_profile.is_available ? '#2e7d32' : '#c62828' }]}>
                      {profile.provider_profile.is_available ? 'Available for hire' : 'Not available'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Verification document status row */}
              {profile.provider_profile.verification_document && (
                <View style={styles.docStatusRow}>
                  <View style={styles.infoIconBox}>
                    <MaterialCommunityIcons name="file-certificate-outline" size={18} color="#1A3C6E" />
                  </View>
                  <View style={styles.infoTextBlock}>
                    <Text style={styles.infoLabel}>Verification Document</Text>
                    <View style={[
                      styles.availPill,
                      { backgroundColor: VERIFICATION_STATUS_CONFIG[verStatus]?.bg || '#F4F6FB' }
                    ]}>
                      <MaterialCommunityIcons
                        name={VERIFICATION_STATUS_CONFIG[verStatus]?.icon || 'clock-outline'}
                        size={12}
                        color={VERIFICATION_STATUS_CONFIG[verStatus]?.color || '#888'}
                      />
                      <Text style={[
                        styles.availPillText,
                        { color: VERIFICATION_STATUS_CONFIG[verStatus]?.color || '#888', marginLeft: 4 }
                      ]}>
                        {VERIFICATION_STATUS_CONFIG[verStatus]?.label || 'Pending'}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </SectionCard>
          )}

          {/* ── EDIT BUTTON ───────────────────────────────────────────────── */}
          <TouchableOpacity style={styles.editBtn} onPress={openEditMode} activeOpacity={0.85}>
            <MaterialCommunityIcons name="pencil-outline" size={18} color="#FFF" />
            <Text style={styles.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>

          <View style={{ height: 30 }} />
        </ScrollView>
      </Animated.View>

      {/* ── EDIT MODAL ────────────────────────────────────────────────────── */}
      <Portal>
        <Modal
          visible={isEditModalVisible}
          onDismiss={() => setEditModalVisible(false)}
          contentContainerStyle={styles.modalSheet}
        >
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

              <View style={styles.sheetHandle} />

              <View style={styles.sheetHeaderRow}>
                <Text style={styles.sheetTitle}>Edit Profile</Text>
                <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                  <MaterialCommunityIcons name="close" size={22} color="#555" />
                </TouchableOpacity>
              </View>

              {/* Avatar picker */}
              <TouchableOpacity onPress={pickImage} style={styles.editAvatarWrap} activeOpacity={0.8}>
                {avatarUri ? (
                  <Avatar.Image size={80} source={{ uri: avatarUri }} />
                ) : (
                  <Avatar.Text size={80} label={initials} style={styles.avatarFallback} labelStyle={styles.avatarLabel} />
                )}
                <View style={styles.editCameraOverlay}>
                  <MaterialCommunityIcons name="camera" size={16} color="#FFF" />
                </View>
                <Text style={styles.changePhotoText}>Change Photo</Text>
              </TouchableOpacity>

              {/* Basic fields */}
              <TextInput label="First Name"  value={firstName}    onChangeText={setFirstName}    mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
              <TextInput label="Last Name"   value={lastName}     onChangeText={setLastName}     mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
              <TextInput label="Location"    value={locationName} onChangeText={setLocationName} mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
              <TextInput label="Bio"         value={bio}          onChangeText={setBio}          mode="outlined" multiline numberOfLines={3} style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />

              {/* Provider-only section */}
              {profile?.user_type === 'PROVIDER' && (
                <>
                  {/* Divider */}
                  <View style={styles.providerDividerRow}>
                    <View style={styles.providerDividerLine} />
                    <Text style={styles.providerDividerLabel}>Provider Info</Text>
                    <View style={styles.providerDividerLine} />
                  </View>

                  <TextInput label="Headline"          value={headline}        onChangeText={setHeadline}        mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
                  <TextInput label="Description"       value={description}     onChangeText={setDescription}     mode="outlined" multiline numberOfLines={3} style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
                  <TextInput label="Experience (yrs)"  value={experienceYears} onChangeText={setExperienceYears} keyboardType="numeric" mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />
                  <TextInput label="Hourly Rate (KES)" value={hourlyRate}      onChangeText={setHourlyRate}      keyboardType="numeric" mode="outlined" style={styles.input} outlineColor="#DDE3F0" activeOutlineColor="#1A3C6E" />

                  {/* Availability toggle */}
                  <View style={styles.switchRow}>
                    <View>
                      <Text style={styles.switchLabel}>Available for hire</Text>
                      <Text style={styles.switchSub}>Customers can book you</Text>
                    </View>
                    <Switch
                      value={isAvailable}
                      onValueChange={setIsAvailable}
                      trackColor={{ true: '#1A3C6E', false: '#CCC' }}
                      thumbColor={isAvailable ? '#F5A623' : '#FFF'}
                    />
                  </View>

                  {/* ── VERIFICATION DOCUMENT DIVIDER ──────────────────── */}
                  <View style={styles.providerDividerRow}>
                    <View style={styles.providerDividerLine} />
                    <Text style={styles.providerDividerLabel}>Verification</Text>
                    <View style={styles.providerDividerLine} />
                  </View>

                  {/* Document upload card */}
                  <DocumentUploadCard
                    docUri={docUri}
                    docName={docName}
                    onPick={pickDocument}
                    verificationStatus={profile?.provider_profile?.verification_status}
                  />

                  {/* ── Post-upload CTA ─────────────────────────────────
                      Shown when a doc is already on file and status is PENDING.
                      Lets the provider skip re-uploading and go straight to pay. */}
                  {!docName &&
                    profile?.provider_profile?.verification_document &&
                    verStatus === 'PENDING' && (
                      <TouchableOpacity
                        style={styles.proceedToVerifyBtn}
                        onPress={() => {
                          setEditModalVisible(false);
                          navigateToVerification();
                        }}
                        activeOpacity={0.85}
                      >
                        <MaterialCommunityIcons name="shield-star-outline" size={18} color="#FFF" />
                        <View style={{ marginLeft: 10, flex: 1 }}>
                          <Text style={styles.proceedBtnTitle}>Proceed to Get Verified</Text>
                          <Text style={styles.proceedBtnSub}>Document submitted — complete verification</Text>
                        </View>
                        <MaterialCommunityIcons name="arrow-right" size={18} color="#FFF" />
                      </TouchableOpacity>
                  )}
                </>
              )}

              {/* Save */}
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

  safeArea:        { flex: 1, backgroundColor: '#1A3C6E' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4F6FB', gap: 12 },
  loaderText:      { color: '#888', fontSize: 14, marginTop: 6 },
  scrollContent:   { backgroundColor: '#F4F6FB', paddingBottom: 30 },

  // ── Hero ─────────────────────────────────────────────────────────────────

  heroBanner: {
    backgroundColor: '#1A3C6E',
    paddingBottom: 36,
    alignItems: 'center',
    overflow: 'hidden',
    paddingTop: 10,
  },
  heroCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.05)', top: -60, right: -40 },
  heroCircle2: { position: 'absolute', width: 120, height: 120, borderRadius: 60,  backgroundColor: 'rgba(255,255,255,0.06)', bottom: -20, left: 20 },

  bannerTopRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20, zIndex: 10 },
  bannerTitle:  { fontSize: 18, fontWeight: '700', color: '#FFF', letterSpacing: 0.3 },
  logoutBtn:    { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },

  avatarWrapper:  { position: 'relative', marginBottom: 12, zIndex: 10 },
  avatarFallback: { backgroundColor: '#2D5FA6' },
  avatarLabel:    { fontSize: 28, fontWeight: '800', color: '#FFF' },
  cameraBadge:    { position: 'absolute', bottom: 2, right: 2, backgroundColor: '#F5A623', borderRadius: 10, width: 22, height: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#1A3C6E' },

  heroName:     { fontSize: 22, fontWeight: '800', color: '#FFF', letterSpacing: 0.3, marginBottom: 3, zIndex: 10 },
  heroUsername: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginBottom: 14, zIndex: 10 },

  badgesRow:     { flexDirection: 'row', gap: 8, zIndex: 10 },
  roleBadge:     { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EBF0FA', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  roleText:      { fontSize: 11, fontWeight: '700', color: '#1A3C6E' },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#1A3C6E', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  verifiedText:  { fontSize: 11, fontWeight: '700', color: '#FFF' },

  // ── Verification Banner ──────────────────────────────────────────────────

  verifBanner: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  verifBannerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  verifIconBox:    { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  verifBannerTitle:{ fontSize: 13, fontWeight: '800', marginBottom: 2 },
  verifBannerSub:  { fontSize: 11, color: '#666', lineHeight: 16 },
  verifActionBtn:  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  verifActionBtnText: { fontSize: 11, fontWeight: '700', color: '#FFF' },

  // ── Section Cards ────────────────────────────────────────────────────────

  sectionCard: { backgroundColor: '#FFF', marginHorizontal: 16, marginTop: 16, borderRadius: 20, padding: 18, elevation: 3, shadowColor: '#1A3C6E', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#1A3C6E', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  sectionDivider: { height: 1, backgroundColor: '#EEF1F8', marginBottom: 14 },

  infoRow:       { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  infoIconBox:   { width: 36, height: 36, borderRadius: 10, backgroundColor: '#EBF0FA', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  infoTextBlock: { flex: 1, justifyContent: 'center' },
  infoLabel:     { fontSize: 11, color: '#999', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  infoValue:     { fontSize: 14, fontWeight: '600', color: '#1A1A2E' },
  bioText:       { fontSize: 14, color: '#555', lineHeight: 22 },

  availabilityRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  availPill:       { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, marginTop: 2 },
  availPillText:   { fontSize: 12, fontWeight: '700' },

  docStatusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },

  editBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 16, marginTop: 22, paddingVertical: 15, borderRadius: 16, backgroundColor: '#1A3C6E', elevation: 4, shadowColor: '#1A3C6E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10 },
  editBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },

  // ── Modal sheet ──────────────────────────────────────────────────────────

  modalSheet: { backgroundColor: '#FFF', marginHorizontal: 0, marginBottom: 0, marginTop: 'auto', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: height * 0.92 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#DDE3F0', alignSelf: 'center', marginBottom: 16 },
  sheetHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  sheetTitle:     { fontSize: 18, fontWeight: '800', color: '#1A1A2E' },

  editAvatarWrap:    { alignItems: 'center', marginBottom: 24, position: 'relative' },
  editCameraOverlay: { position: 'absolute', top: 0, bottom: 0, left: '50%', right: 0, width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', marginLeft: -40 },
  changePhotoText:   { marginTop: 8, fontSize: 13, color: '#1A3C6E', fontWeight: '600' },

  input: { marginBottom: 14, backgroundColor: '#FFF', fontSize: 14 },

  providerDividerRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 10 },
  providerDividerLine:  { flex: 1, height: 1, backgroundColor: '#EEF1F8' },
  providerDividerLabel: { fontSize: 11, fontWeight: '800', color: '#1A3C6E', textTransform: 'uppercase', letterSpacing: 0.8 },

  switchRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F4F6FB', padding: 14, borderRadius: 14, marginBottom: 14 },
  switchLabel: { fontSize: 14, fontWeight: '700', color: '#1A1A2E' },
  switchSub:   { fontSize: 12, color: '#888', marginTop: 2 },

  // ── Document Upload Card ─────────────────────────────────────────────────

  docCard: { backgroundColor: '#F8F9FD', borderRadius: 16, borderWidth: 1, borderColor: '#DDE3F0', padding: 16, marginBottom: 16 },
  docCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  docCardTitle:  { fontSize: 14, fontWeight: '800', color: '#1A1A2E', flex: 1 },
  docApprovedPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  docApprovedPillText: { fontSize: 10, fontWeight: '700', color: '#2e7d32' },

  docCardSub: { fontSize: 12, color: '#888', lineHeight: 18, marginBottom: 10 },

  docFormatsRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  docFormatPill:   { backgroundColor: '#EBF0FA', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginRight: 6 },
  docFormatText:   { fontSize: 10, fontWeight: '700', color: '#1A3C6E' },
  docFormatNote:   { fontSize: 11, color: '#AAA' },

  docUploadZone: {
    borderWidth: 1.5,
    borderColor: '#DDE3F0',
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#FFF',
    marginBottom: 10,
  },
  docUploadZoneFilled: {
    borderStyle: 'solid',
    borderColor: '#1A3C6E',
    backgroundColor: '#EBF0FA',
  },
  docUploadZoneExisting: {
    borderStyle: 'solid',
    borderColor: '#A5D6A7',
    backgroundColor: '#F1F8F1',
  },
  docUploadIconCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#EBF0FA', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  docUploadZoneText:   { fontSize: 14, fontWeight: '700', color: '#1A3C6E', marginBottom: 4 },
  docUploadZoneSub:    { fontSize: 12, color: '#AAA' },

  docUploadedRow:  { flexDirection: 'row', alignItems: 'center', width: '100%' },
  docPickedName:   { fontSize: 13, fontWeight: '700', color: '#1A1A2E' },
  docPickedSub:    { fontSize: 11, color: '#888', marginTop: 2 },

  docDisclaimer:     { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  docDisclaimerText: { fontSize: 11, color: '#999', flex: 1, lineHeight: 16 },

  // ── Proceed to verification button ──────────────────────────────────────

  proceedToVerifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2e7d32',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#2e7d32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  proceedBtnTitle: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  proceedBtnSub:   { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  // ── Save button ──────────────────────────────────────────────────────────

  saveBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 16, backgroundColor: '#1A3C6E', marginTop: 6, elevation: 4, shadowColor: '#1A3C6E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10 },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },

  snackbar: { backgroundColor: '#1A3C6E', borderRadius: 12, marginBottom: 12, marginHorizontal: 16 },
});

export default ProfileScreen;