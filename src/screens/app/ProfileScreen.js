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
  RefreshControl,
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
};

// ── Verification status config ─────────────────────────────────────────────────
const VERIF = {
  APPROVED: { label: 'Verified',          icon: 'check-decagram',      bg: C.greenLight, color: C.green, border: '#A5D6A7' },
  PENDING:  { label: 'Under Review',      icon: 'clock-outline',       bg: C.amberLight, color: C.amber, border: '#FFE082' },
  REJECTED: { label: 'Document Rejected', icon: 'alert-circle-outline', bg: C.redLight,  color: C.red,   border: '#EF9A9A' },
  NONE:     { label: 'Not Verified',      icon: 'shield-off-outline',  bg: '#F4F6FB',    color: C.grey,  border: C.border  },
};

// ─── Info Row ──────────────────────────────────────────────────────────────────
const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>
      <MaterialCommunityIcons name={icon} size={17} color={C.teal} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '—'}</Text>
    </View>
  </View>
);

// ─── Section Card ──────────────────────────────────────────────────────────────
const SectionCard = ({ title, icon, children }) => (
  <View style={styles.sectionCard}>
    <View style={styles.sectionHeader}>
      <MaterialCommunityIcons name={icon} size={15} color={C.teal} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={styles.sectionDivider} />
    {children}
  </View>
);

// ─── Verification Banner ───────────────────────────────────────────────────────
const VerificationBanner = ({ providerProfile, onUploadPress, onPayPress }) => {
  const status = providerProfile?.verification_status || 'NONE';
  const cfg    = VERIF[status] || VERIF.NONE;

  return (
    <View style={[styles.verifBanner, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
      <View style={[styles.verifIconWrap, { backgroundColor: cfg.color + '22' }]}>
        <MaterialCommunityIcons name={cfg.icon} size={22} color={cfg.color} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[styles.verifTitle, { color: cfg.color }]}>{cfg.label}</Text>
        <Text style={styles.verifSub}>
          {status === 'REJECTED' && providerProfile?.verification_note
            ? `Reason: ${providerProfile.verification_note}`
            : status === 'PENDING'
              ? 'Document under review by our team.'
              : status === 'APPROVED'
                ? 'Your account is fully verified.'
                : 'Upload a document to get verified.'}
        </Text>
      </View>

      {(status === 'NONE' || status === 'REJECTED') && (
        <TouchableOpacity style={[styles.verifBtn, { backgroundColor: cfg.color }]} onPress={onUploadPress}>
          <MaterialCommunityIcons name="upload-outline" size={13} color="#FFF" />
          <Text style={styles.verifBtnText}>Upload</Text>
        </TouchableOpacity>
      )}

      {status === 'PENDING' && (
        <TouchableOpacity style={[styles.verifBtn, { backgroundColor: C.teal }]} onPress={onPayPress}>
          <MaterialCommunityIcons name="shield-star-outline" size={13} color="#FFF" />
          <Text style={styles.verifBtnText}>Verify</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ─── Document Upload Card ──────────────────────────────────────────────────────
const DocumentUploadCard = ({ docUri, docName, onPick, verificationStatus }) => {
  const hasPicked   = !!docName;
  const hasExisting = !!docUri && !docName;

  return (
    <View style={styles.docCard}>
      <View style={styles.docCardTop}>
        <MaterialCommunityIcons name="file-certificate-outline" size={17} color={C.teal} />
        <Text style={styles.docCardTitle}>Verification Document</Text>
        {verificationStatus === 'APPROVED' && (
          <View style={styles.docApprovedPill}>
            <MaterialCommunityIcons name="check" size={10} color={C.green} />
            <Text style={styles.docApprovedText}>Approved</Text>
          </View>
        )}
      </View>

      <Text style={styles.docCardSub}>
        Upload a professional certificate, qualification, or government ID.
      </Text>

      <View style={styles.docFormats}>
        {['PDF', 'JPG', 'PNG'].map(f => (
          <View key={f} style={styles.docFormatPill}>
            <Text style={styles.docFormatText}>{f}</Text>
          </View>
        ))}
        <Text style={styles.docFormatNote}>  Max 5 MB</Text>
      </View>

      <TouchableOpacity
        style={[
          styles.docZone,
          hasPicked   && styles.docZonePicked,
          hasExisting && !hasPicked && styles.docZoneExisting,
        ]}
        onPress={onPick}
        activeOpacity={0.8}
      >
        {hasPicked ? (
          <View style={styles.docZoneRow}>
            <MaterialCommunityIcons name="file-check-outline" size={26} color={C.teal} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.docZoneFileName} numberOfLines={1}>{docName}</Text>
              <Text style={styles.docZoneFileSub}>Tap to change</Text>
            </View>
            <MaterialCommunityIcons name="swap-horizontal" size={17} color={C.teal} />
          </View>
        ) : hasExisting ? (
          <View style={styles.docZoneRow}>
            <MaterialCommunityIcons name="file-check" size={26} color={C.green} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[styles.docZoneFileName, { color: C.green }]}>Document on file</Text>
              <Text style={styles.docZoneFileSub}>Tap to replace</Text>
            </View>
            <MaterialCommunityIcons name="swap-horizontal" size={17} color={C.green} />
          </View>
        ) : (
          <>
            <View style={styles.docZoneIconCircle}>
              <MaterialCommunityIcons name="upload-outline" size={24} color={C.teal} />
            </View>
            <Text style={styles.docZoneTitle}>Tap to select a file</Text>
            <Text style={styles.docZoneSub}>PDF, JPG or PNG</Text>
          </>
        )}
      </TouchableOpacity>

      <View style={styles.docDisclaimer}>
        <MaterialCommunityIcons name="lock-outline" size={12} color={C.grey} />
        <Text style={styles.docDisclaimerText}>
          Stored securely and only reviewed by our verification team.
        </Text>
      </View>
    </View>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN SCREEN
// ══════════════════════════════════════════════════════════════════════════════
const ProfileScreen = () => {
  const { logout, setUser } = useContext(AuthContext);
  const navigation = useNavigation();

  const [profile,          setProfile]          = useState(null);
  const [loading,          setLoading]          = useState(true);
  const [refreshing,       setRefreshing]       = useState(false);
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [updating,         setUpdating]         = useState(false);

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
  const [docUri,          setDocUri]          = useState(null);
  const [docName,         setDocName]         = useState(null);
  const [docMime,         setDocMime]         = useState(null);

  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async (isRefresh = false) => {
    try {
      isRefresh ? setRefreshing(true) : setLoading(true);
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
      setRefreshing(false);
    }
  };

  const onRefresh = () => fetchProfile(true);

  const openEditMode = () => {
    if (!profile) return;
    setFirstName(profile.first_name || '');
    setLastName(profile.last_name || '');
    setBio(profile.profile?.bio || '');
    setLocationName(profile.profile?.location_name || '');
    setAvatarUri(profile.profile?.avatar || null);
    setDocUri(null); setDocName(null); setDocMime(null);

    if (profile.user_type === 'PROVIDER' && profile.provider_profile) {
      setHeadline(profile.provider_profile.headline || '');
      setDescription(profile.provider_profile.description || '');
      setExperienceYears(profile.provider_profile.experience_years?.toString() || '');
      setHourlyRate(profile.provider_profile.hourly_rate?.toString() || '');
      setIsAvailable(profile.provider_profile.is_available ?? true);
    }
    setEditModalVisible(true);
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setSnackbar({ visible: true, message: 'Photo permission required.' }); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7, allowsEditing: true, aspect: [1, 1],
    });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset.size && asset.size > 5 * 1024 * 1024) { Alert.alert('Too large', 'Max file size is 5 MB.'); return; }
      setDocUri(asset.uri); setDocName(asset.name); setDocMime(asset.mimeType || 'application/octet-stream');
    } catch {
      setSnackbar({ visible: true, message: 'Could not open document picker.' });
    }
  };

  const handleUpdateProfile = async () => {
    try {
      setUpdating(true);
      const formData = new FormData();
      formData.append('first_name', firstName);
      formData.append('last_name',  lastName);
      formData.append('bio',        bio);
      formData.append('location_name', locationName);

      if (avatarUri && avatarUri !== profile.profile?.avatar && avatarUri.startsWith('file')) {
        const ext = avatarUri.split('.').pop();
        formData.append('avatar', { uri: avatarUri, name: `avatar.${ext}`, type: `image/${ext === 'jpg' ? 'jpeg' : ext}` });
      }

      if (profile.user_type === 'PROVIDER') {
        formData.append('headline',         headline);
        formData.append('description',      description);
        formData.append('experience_years', experienceYears);
        formData.append('hourly_rate',      hourlyRate);
        formData.append('is_available',     isAvailable);
        if (docUri && docName) {
          formData.append('verification_document', { uri: docUri, name: docName, type: docMime });
        }
      }

      const res = await apiClient.patch('/api/auth/profile/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile(res.data);
      setUser?.(res.data);
      setEditModalVisible(false);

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

  const navigateToVerification = () => navigation.navigate('Home', { screen: 'PlanSelection' });

  if (loading) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color={C.teal} />
        <Text style={styles.loaderText}>Loading profile…</Text>
      </View>
    );
  }

  const displayName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || profile?.username;
  const initials    = profile?.username?.slice(0, 2).toUpperCase() || 'ME';
  const isProvider  = profile?.user_type === 'PROVIDER';
  const verStatus   = profile?.provider_profile?.verification_status || 'NONE';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={C.teal} />

      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={C.teal}
              colors={[C.teal]}
              progressBackgroundColor={C.card}
            />
          }
        >

          {/* ── HERO ──────────────────────────────────────────────────────── */}
          <View style={styles.hero}>
            <View style={styles.heroCircle1} />
            <View style={styles.heroCircle2} />

            {/* Top bar */}
            <View style={styles.heroBar}>
              <Text style={styles.heroBarTitle}>My Profile</Text>
              <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                <MaterialCommunityIcons name="logout-variant" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>

            {/* Avatar */}
            <TouchableOpacity style={styles.avatarWrap} onPress={openEditMode} activeOpacity={0.85}>
              {profile?.profile?.avatar ? (
                <Avatar.Image size={100} source={{ uri: profile.profile.avatar }} />
              ) : (
                <Avatar.Text size={100} label={initials} style={styles.avatarFallback} labelStyle={styles.avatarLabel} />
              )}
              <View style={styles.cameraBadge}>
                <MaterialCommunityIcons name="camera" size={13} color="#FFF" />
              </View>
            </TouchableOpacity>

            <Text style={styles.heroName}>{displayName}</Text>
            <Text style={styles.heroUsername}>@{profile?.username}</Text>

            {/* Badges */}
            <View style={styles.badgesRow}>
              <View style={styles.roleBadge}>
                <MaterialCommunityIcons
                  name={isProvider ? 'briefcase-outline' : 'account-outline'}
                  size={11} color={C.teal}
                />
                <Text style={styles.roleText}>{profile?.user_type}</Text>
              </View>
              {profile?.is_verified && (
                <View style={styles.verifiedBadge}>
                  <MaterialCommunityIcons name="check-decagram" size={11} color="#FFF" />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              )}
            </View>
          </View>

          {/* ── BODY ──────────────────────────────────────────────────────── */}
          <View style={styles.body}>

            {/* Verification banner */}
            {isProvider && (
              <VerificationBanner
                providerProfile={profile?.provider_profile}
                onUploadPress={openEditMode}
                onPayPress={navigateToVerification}
              />
            )}

            {/* Account info */}
            <SectionCard title="Account Info" icon="account-circle-outline">
              <InfoRow icon="email-outline"     label="Email"    value={profile?.email} />
              <InfoRow icon="map-marker-outline" label="Location" value={profile?.profile?.location_name} />
            </SectionCard>

            {/* About */}
            <SectionCard title="About Me" icon="text-box-outline">
              <Text style={styles.bioText}>
                {profile?.profile?.bio || 'No bio yet. Tap Edit Profile to add one.'}
              </Text>
            </SectionCard>

            {/* Provider details */}
            {isProvider && profile?.provider_profile && (
              <SectionCard title="Provider Details" icon="briefcase-outline">
                <InfoRow icon="format-title"  label="Headline"    value={profile.provider_profile.headline} />
                <InfoRow icon="clock-outline" label="Experience"  value={profile.provider_profile.experience_years ? `${profile.provider_profile.experience_years} yrs` : null} />
                <InfoRow icon="cash-multiple" label="Hourly Rate" value={profile.provider_profile.hourly_rate ? `KES ${profile.provider_profile.hourly_rate}` : null} />

                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <MaterialCommunityIcons name="check-circle-outline" size={17} color={C.teal} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Availability</Text>
                    <View style={[styles.availPill, { backgroundColor: profile.provider_profile.is_available ? C.greenLight : C.redLight }]}>
                      <Text style={[styles.availPillText, { color: profile.provider_profile.is_available ? C.green : C.red }]}>
                        {profile.provider_profile.is_available ? 'Available for hire' : 'Not available'}
                      </Text>
                    </View>
                  </View>
                </View>

                {profile.provider_profile.verification_document && (
                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <MaterialCommunityIcons name="file-certificate-outline" size={17} color={C.teal} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.infoLabel}>Verification Document</Text>
                      <View style={[styles.availPill, { backgroundColor: VERIF[verStatus]?.bg || '#F4F6FB' }]}>
                        <MaterialCommunityIcons name={VERIF[verStatus]?.icon || 'clock-outline'} size={11} color={VERIF[verStatus]?.color || C.grey} />
                        <Text style={[styles.availPillText, { color: VERIF[verStatus]?.color || C.grey, marginLeft: 4 }]}>
                          {VERIF[verStatus]?.label || 'Pending'}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </SectionCard>
            )}

            {/* Edit button */}
            <TouchableOpacity style={styles.editBtn} onPress={openEditMode} activeOpacity={0.85}>
              <MaterialCommunityIcons name="pencil-outline" size={17} color="#FFF" />
              <Text style={styles.editBtnText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </Animated.View>

      {/* ── EDIT MODAL ──────────────────────────────────────────────────── */}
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
                  <MaterialCommunityIcons name="close" size={22} color={C.grey} />
                </TouchableOpacity>
              </View>

              {/* Avatar picker */}
              <TouchableOpacity onPress={pickImage} style={styles.editAvatarWrap} activeOpacity={0.8}>
                {avatarUri
                  ? <Avatar.Image size={80} source={{ uri: avatarUri }} />
                  : <Avatar.Text size={80} label={initials} style={styles.avatarFallback} labelStyle={styles.avatarLabel} />
                }
                <View style={styles.editCameraOverlay}>
                  <MaterialCommunityIcons name="camera" size={16} color="#FFF" />
                </View>
                <Text style={styles.changePhotoText}>Change Photo</Text>
              </TouchableOpacity>

              {/* Basic fields */}
              {[
                { label: 'First Name', value: firstName,    onChange: setFirstName    },
                { label: 'Last Name',  value: lastName,     onChange: setLastName     },
                { label: 'Location',   value: locationName, onChange: setLocationName },
              ].map(f => (
                <TextInput
                  key={f.label} label={f.label} value={f.value} onChangeText={f.onChange}
                  mode="outlined" outlineColor={C.border} activeOutlineColor={C.teal}
                  style={styles.input}
                />
              ))}
              <TextInput
                label="Bio" value={bio} onChangeText={setBio}
                mode="outlined" multiline numberOfLines={3}
                outlineColor={C.border} activeOutlineColor={C.teal} style={styles.input}
              />

              {/* Provider fields */}
              {profile?.user_type === 'PROVIDER' && (
                <>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerLabel}>Provider Info</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <TextInput label="Headline"    value={headline}    onChangeText={setHeadline}
                    mode="outlined" outlineColor={C.border} activeOutlineColor={C.teal} style={styles.input} />
                  <TextInput label="Description" value={description} onChangeText={setDescription}
                    mode="outlined" multiline numberOfLines={3} outlineColor={C.border} activeOutlineColor={C.teal} style={styles.input} />
                  <TextInput label="Experience (yrs)"  value={experienceYears} onChangeText={setExperienceYears}
                    keyboardType="numeric" mode="outlined" outlineColor={C.border} activeOutlineColor={C.teal} style={styles.input} />
                  <TextInput label="Hourly Rate (KES)" value={hourlyRate}      onChangeText={setHourlyRate}
                    keyboardType="numeric" mode="outlined" outlineColor={C.border} activeOutlineColor={C.teal} style={styles.input} />

                  <View style={styles.switchRow}>
                    <View>
                      <Text style={styles.switchLabel}>Available for hire</Text>
                      <Text style={styles.switchSub}>Customers can book you</Text>
                    </View>
                    <Switch
                      value={isAvailable} onValueChange={setIsAvailable}
                      trackColor={{ true: C.teal, false: C.border }}
                      thumbColor={isAvailable ? C.amber : '#FFF'}
                    />
                  </View>

                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerLabel}>Verification</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <DocumentUploadCard
                    docUri={docUri} docName={docName} onPick={pickDocument}
                    verificationStatus={profile?.provider_profile?.verification_status}
                  />

                  {!docName && profile?.provider_profile?.verification_document && verStatus === 'PENDING' && (
                    <TouchableOpacity
                      style={styles.proceedBtn}
                      onPress={() => { setEditModalVisible(false); navigateToVerification(); }}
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

              <TouchableOpacity
                style={[styles.saveBtn, updating && { opacity: 0.65 }]}
                onPress={handleUpdateProfile}
                disabled={updating}
                activeOpacity={0.85}
              >
                {updating
                  ? <ActivityIndicator size="small" color="#FFF" />
                  : <><MaterialCommunityIcons name="content-save-outline" size={17} color="#FFF" /><Text style={styles.saveBtnText}>Save Changes</Text></>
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

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: C.teal },
  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg, gap: 12 },
  loaderText: { color: C.grey, fontSize: 14 },

  scrollContent: { backgroundColor: C.bg, paddingBottom: 40 },

  // Hero
  hero: {
    backgroundColor: C.teal,
    paddingBottom: 40,
    alignItems: 'center',
    overflow: 'hidden',
    paddingTop: 8,
  },
  heroCircle1: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.05)', top: -60, right: -40 },
  heroCircle2: { position: 'absolute', width: 130, height: 130, borderRadius: 65,  backgroundColor: 'rgba(255,255,255,0.06)', bottom: -20, left: 20 },

  heroBar:      { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 22, zIndex: 10 },
  heroBarTitle: { fontSize: 17, fontWeight: '700', color: '#FFF', letterSpacing: 0.2 },
  logoutBtn:    { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },

  avatarWrap:    { position: 'relative', marginBottom: 14, zIndex: 10 },
  avatarFallback:{ backgroundColor: '#1A5E62' },
  avatarLabel:   { fontSize: 30, fontWeight: '800', color: '#FFF' },
  cameraBadge:   { position: 'absolute', bottom: 2, right: 2, backgroundColor: C.amber, borderRadius: 10, width: 24, height: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: C.teal },

  heroName:     { fontSize: 22, fontWeight: '800', color: '#FFF', letterSpacing: -0.3, marginBottom: 3, zIndex: 10 },
  heroUsername: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 14, zIndex: 10 },

  badgesRow:     { flexDirection: 'row', gap: 8, zIndex: 10 },
  roleBadge:     { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  roleText:      { fontSize: 11, fontWeight: '700', color: C.teal },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.tealDark, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  verifiedText:  { fontSize: 11, fontWeight: '700', color: '#FFF' },

  // Body
  body: { padding: 16, gap: 0 },

  // Verification banner
  verifBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 16, borderWidth: 1, padding: 14,
    marginBottom: 16,
  },
  verifIconWrap: { width: 42, height: 42, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  verifTitle:    { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  verifSub:      { fontSize: 11, color: C.textSub, lineHeight: 16 },
  verifBtn:      { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  verifBtnText:  { fontSize: 11, fontWeight: '700', color: '#FFF' },

  // Section cards
  sectionCard: {
    backgroundColor: C.card, borderRadius: 20, padding: 18, marginBottom: 14,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8,
  },
  sectionHeader:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle:   { fontSize: 13, fontWeight: '800', color: C.teal, textTransform: 'uppercase', letterSpacing: 0.6 },
  sectionDivider: { height: 1, backgroundColor: C.border, marginBottom: 14 },

  infoRow:   { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  infoIcon:  { width: 34, height: 34, borderRadius: 10, backgroundColor: C.tealLight, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  infoLabel: { fontSize: 10, color: C.grey, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '600', color: C.text },
  bioText:   { fontSize: 14, color: C.textSub, lineHeight: 22 },

  availPill:     { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, marginTop: 3 },
  availPillText: { fontSize: 12, fontWeight: '700' },

  editBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8, paddingVertical: 15, borderRadius: 16, backgroundColor: C.teal, elevation: 4, shadowColor: C.teal, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10 },
  editBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },

  // Modal
  modalSheet:     { backgroundColor: C.card, marginHorizontal: 0, marginBottom: 0, marginTop: 'auto', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: height * 0.92 },
  sheetHandle:    { width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, alignSelf: 'center', marginBottom: 16 },
  sheetHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  sheetTitle:     { fontSize: 18, fontWeight: '800', color: C.text },

  editAvatarWrap:    { alignItems: 'center', marginBottom: 24, position: 'relative' },
  editCameraOverlay: { position: 'absolute', top: 0, left: '50%', width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center', marginLeft: -40 },
  changePhotoText:   { marginTop: 8, fontSize: 13, color: C.teal, fontWeight: '600' },

  input: { marginBottom: 14, backgroundColor: C.card, fontSize: 14 },

  dividerRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 10 },
  dividerLine:  { flex: 1, height: 1, backgroundColor: C.border },
  dividerLabel: { fontSize: 11, fontWeight: '800', color: C.teal, textTransform: 'uppercase', letterSpacing: 0.8 },

  switchRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.bg, padding: 14, borderRadius: 14, marginBottom: 14 },
  switchLabel: { fontSize: 14, fontWeight: '700', color: C.text },
  switchSub:   { fontSize: 12, color: C.grey, marginTop: 2 },

  // Doc card
  docCard:        { backgroundColor: '#F8F9FD', borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 16 },
  docCardTop:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  docCardTitle:   { fontSize: 14, fontWeight: '800', color: C.text, flex: 1 },
  docApprovedPill:{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.greenLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  docApprovedText:{ fontSize: 10, fontWeight: '700', color: C.green },
  docCardSub:     { fontSize: 12, color: C.grey, lineHeight: 18, marginBottom: 10 },
  docFormats:     { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  docFormatPill:  { backgroundColor: C.tealLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginRight: 6 },
  docFormatText:  { fontSize: 10, fontWeight: '700', color: C.teal },
  docFormatNote:  { fontSize: 11, color: '#AAA' },

  docZone:         { borderWidth: 1.5, borderColor: C.border, borderStyle: 'dashed', borderRadius: 14, padding: 20, alignItems: 'center', backgroundColor: '#FFF', marginBottom: 10 },
  docZonePicked:   { borderStyle: 'solid', borderColor: C.teal, backgroundColor: C.tealLight },
  docZoneExisting: { borderStyle: 'solid', borderColor: '#A5D6A7', backgroundColor: '#F1F8F1' },
  docZoneIconCircle:{ width: 50, height: 50, borderRadius: 25, backgroundColor: C.tealLight, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  docZoneTitle:    { fontSize: 13, fontWeight: '700', color: C.teal, marginBottom: 3 },
  docZoneSub:      { fontSize: 12, color: '#AAA' },
  docZoneRow:      { flexDirection: 'row', alignItems: 'center', width: '100%' },
  docZoneFileName: { fontSize: 13, fontWeight: '700', color: C.text },
  docZoneFileSub:  { fontSize: 11, color: C.grey, marginTop: 2 },
  docDisclaimer:   { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  docDisclaimerText:{ fontSize: 11, color: C.grey, flex: 1, lineHeight: 16 },

  proceedBtn:      { flexDirection: 'row', alignItems: 'center', backgroundColor: C.green, borderRadius: 16, padding: 16, marginBottom: 16, elevation: 3, shadowColor: C.green, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 8 },
  proceedBtnTitle: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  proceedBtnSub:   { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  saveBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 16, backgroundColor: C.teal, marginTop: 6, elevation: 4 },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },

  snackbar: { backgroundColor: C.tealDark, borderRadius: 12, marginBottom: 12, marginHorizontal: 16 },
});

export default ProfileScreen;
