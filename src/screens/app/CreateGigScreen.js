import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Animated,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  TextInput,
  ActivityIndicator,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import apiClient from '../../api/client';

// ── Palette ───────────────────────────────────────────────────────────────────
const C = {
  navy:      '#1A3C6E',
  navyLight: '#EBF0FA',
  teal:      '#0D7377',
  tealLight: '#E0F4F5',
  bg:        '#F4F6FB',
  card:      '#FFFFFF',
  text:      '#1A1C22',
  textSub:   '#6B7280',
  border:    '#E2E8F0',
  grey:      '#94A3B8',
  error:     '#D64045',
};

// ── Field config ─────────────────────────────────────────────────────────────
const FIELDS = [
  {
    key:         'title',
    label:       'Gig Title',
    placeholder: 'e.g. Professional House Cleaning',
    icon:        'tag-outline',
    multiline:   false,
    hint:        'Keep it short and specific',
  },
  {
    key:         'description',
    label:       'Description',
    placeholder: 'Describe what you offer, your experience, tools you use…',
    icon:        'text-box-outline',
    multiline:   true,
    hint:        'A clear description gets more bookings',
  },
  {
    key:         'price',
    label:       'Price (KES)',
    placeholder: 'e.g. 1500',
    icon:        'cash-multiple',
    multiline:   false,
    keyboardType: 'numeric',
    hint:        'Set a fair starting rate',
  },
  {
    key:         'location',
    label:       'Service Area',
    placeholder: 'e.g. Nairobi, Westlands',
    icon:        'map-marker-outline',
    multiline:   false,
    hint:        'Where can you offer this service?',
  },
];

const CreateGigScreen = ({ navigation }) => {
  // ── State ──────────────────────────────────────────────────────────────────
  const [form, setForm] = useState({
    title:       '',
    description: '',
    price:       '',
    location:    '',
    category:    '', // Added category to form state
  });
  
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingCats, setFetchingCats] = useState(true);
  const [errors, setErrors] = useState({});
  const [focused, setFocused] = useState(null);

  const btnScale = useRef(new Animated.Value(1)).current;

  // ── Fetch Categories ───────────────────────────────────────────────────────
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setFetchingCats(true);
        const response = await apiClient.get('/api/services/categories/');
        setCategories(response.data);
      } catch (error) {
        console.log('Failed to load categories', error);
      } finally {
        setFetchingCats(false);
      }
    };
    fetchCategories();
  }, []);

  const animatePress = () => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(btnScale, { toValue: 1,    duration: 80, useNativeDriver: true }),
    ]).start();
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!form.category)           e.category    = 'Category is required';
    if (!form.title.trim())       e.title       = 'Title is required';
    if (!form.description.trim()) e.description = 'Description is required';
    if (!form.price.trim())       e.price       = 'Price is required';
    if (isNaN(Number(form.price))) e.price      = 'Enter a valid number';
    if (!form.location.trim())    e.location    = 'Location is required';
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    animatePress();
    if (!validate()) return;

    try {
      setLoading(true);
      // Corrected endpoint based on your URLconf logs
      await apiClient.post('/api/services/listings/', {
        title:       form.title,
        description: form.description,
        price:       parseFloat(form.price),
        location:    form.location,
        category_id:    form.category, 
      });
      Alert.alert('Success', 'Gig posted successfully!');
      navigation.goBack();
    } catch (error) {
      console.log(error.response?.data || error.message);
      Alert.alert('Error', 'Failed to create gig. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={C.navy} />

      <View style={styles.navBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.navTitles}>
          <Text style={styles.navTitle}>Create a Gig</Text>
          <Text style={styles.navSub}>Fill in the details below</Text>
        </View>
        <View style={styles.navIconBox}>
          <MaterialCommunityIcons name="briefcase-plus-outline" size={20} color="rgba(255,255,255,0.7)" />
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          <View style={styles.formCard}>
            
            {/* Category Field (Added to UI) */}
            <View style={[styles.fieldGroup, styles.fieldGroupBorder]}>
              <View style={styles.labelRow}>
                <View style={[styles.fieldIconBox, focused === 'category' && styles.fieldIconBoxActive]}>
                  <MaterialCommunityIcons name="format-list-bulleted" size={16} color={focused === 'category' ? C.navy : C.grey} />
                </View>
                <Text style={styles.fieldLabel}>Category</Text>
              </View>
              <View style={[styles.pickerContainer, errors.category && styles.inputError]}>
                {fetchingCats ? (
                  <ActivityIndicator size="small" color={C.navy} style={{ padding: 12 }} />
                ) : (
                  <Picker
                    selectedValue={form.category}
                    onValueChange={(val) => updateField('category', val)}
                    onFocus={() => setFocused('category')}
                    onBlur={() => setFocused(null)}
                  >
                    <Picker.Item label="Select a category..." value="" color={C.grey} />
                    {categories.map(cat => (
                      <Picker.Item key={cat.id} label={cat.name} value={cat.id} />
                    ))}
                  </Picker>
                )}
              </View>
              {errors.category && <View style={styles.errorRow}><Text style={styles.errorText}>{errors.category}</Text></View>}
            </View>

            {/* Dynamic Fields (Title, Desc, Price, Location) */}
            {FIELDS.map((field, index) => (
              <View key={field.key} style={[styles.fieldGroup, index < FIELDS.length - 1 && styles.fieldGroupBorder]}>
                <View style={styles.labelRow}>
                  <View style={[styles.fieldIconBox, focused === field.key && styles.fieldIconBoxActive]}>
                    <MaterialCommunityIcons name={field.icon} size={16} color={focused === field.key ? C.navy : C.grey} />
                  </View>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                </View>

                <TextInput
                  value={form[field.key]}
                  onChangeText={val => updateField(field.key, val)}
                  placeholder={field.placeholder}
                  placeholderTextColor={C.grey}
                  multiline={field.multiline}
                  numberOfLines={field.multiline ? 4 : 1}
                  keyboardType={field.keyboardType || 'default'}
                  mode="flat"
                  underlineColor="transparent"
                  activeUnderlineColor="transparent"
                  style={[
                    styles.input,
                    field.multiline && styles.inputMultiline,
                    focused === field.key && styles.inputFocused,
                    errors[field.key] && styles.inputError,
                  ]}
                  onFocus={() => setFocused(field.key)}
                  onBlur={() => setFocused(null)}
                />

                {errors[field.key] ? (
                  <View style={styles.errorRow}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={12} color={C.error} />
                    <Text style={styles.errorText}>{errors[field.key]}</Text>
                  </View>
                ) : (
                  <Text style={styles.hintText}>{field.hint}</Text>
                )}
              </View>
            ))}
          </View>

          <View style={styles.tipsCard}>
            <View style={styles.tipsHeader}>
              <MaterialCommunityIcons name="lightbulb-outline" size={16} color={C.teal} />
              <Text style={styles.tipsTitle}>Tips for a great gig</Text>
            </View>
            {['Use clear, specific titles', 'Mention tools and availability', 'Set a competitive price'].map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>

          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.9}
            >
              {loading ? (
                <ActivityIndicator size={20} color="#FFF" />
              ) : (
                <>
                  <MaterialCommunityIcons name="send-outline" size={18} color="#FFF" />
                  <Text style={styles.submitBtnText}>Post Gig</Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.navy },
  navBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 20, backgroundColor: C.navy },
  backBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  navTitles: { flex: 1 },
  navTitle:  { fontSize: 20, fontWeight: '800', color: '#FFF' },
  navSub:    { fontSize: 12, color: 'rgba(255,255,255,0.55)' },
  navIconBox: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', justifyContent: 'center', alignItems: 'center' },
  scroll: { backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 48 },
  formCard: { backgroundColor: C.card, borderRadius: 22, overflow: 'hidden', marginBottom: 16, elevation: 2 },
  fieldGroup: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 12 },
  fieldGroupBorder: { borderBottomWidth: 1, borderBottomColor: C.border },
  labelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  fieldIconBox: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  fieldIconBoxActive: { backgroundColor: C.navyLight },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: C.text },
  input: { backgroundColor: '#F8FAFC', borderRadius: 12, fontSize: 14, color: C.text, borderWidth: 1.5, borderColor: C.border, paddingHorizontal: 2, minHeight: 46 },
  pickerContainer: { backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1.5, borderColor: C.border, justifyContent: 'center' },
  inputMultiline: { minHeight: 100, textAlignVertical: 'top' },
  inputFocused: { borderColor: C.navy, backgroundColor: '#FFF' },
  inputError: { borderColor: C.error },
  hintText:  { fontSize: 11, color: C.grey, marginTop: 5 },
  errorRow:  { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  errorText: { fontSize: 11, color: C.error, fontWeight: '600' },
  tipsCard: { backgroundColor: C.tealLight, borderRadius: 18, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#B2DFDF' },
  tipsHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  tipsTitle: { fontSize: 13, fontWeight: '700', color: C.teal },
  tipRow:    { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  tipDot:    { width: 5, height: 5, borderRadius: 3, backgroundColor: C.teal, marginTop: 5 },
  tipText: { fontSize: 12, color: '#085255', flex: 1 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: C.navy, borderRadius: 18, paddingVertical: 16, elevation: 6 },
  submitBtnDisabled: { opacity: 0.65 },
  submitBtnText: { fontSize: 16, fontWeight: '800', color: '#FFF' },
});

export default CreateGigScreen;