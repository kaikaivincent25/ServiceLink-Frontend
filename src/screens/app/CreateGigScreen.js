import React, { useState, useContext, useEffect, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Image,
  FlatList
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Portal,
  Modal,
  Snackbar,
  HelperText,
  RadioButton,
  Surface,
  IconButton
} from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import apiClient from '../../api/client';
import { AuthContext } from '../../context/AuthContext';

const CreateGigScreen = ({ navigation }) => {
  const { user } = useContext(AuthContext);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [priceType, setPriceType] = useState('FIXED'); // Matches Backend: FIXED, HOURLY, NEGOTIABLE
  const [category, setCategory] = useState(null);
  const [images, setImages] = useState([]); // Placeholder for images
  
  // UI State
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });

  // Refs for Focus Flow
  const priceRef = useRef(null);
  const descRef = useRef(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await apiClient.get('/api/services/categories/');
      setCategories(res.data);
    } catch (error) {
      showToast('Could not load categories', 'error');
    }
  };

  const validate = () => {
    let tempErrors = {};
    if (!title) tempErrors.title = "Give your service a catchy title";
    if (!description) tempErrors.description = "Describe what you offer";
    if (!price) tempErrors.price = "Set a price";
    if (!category) tempErrors.category = "Select a category";
    
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (!validate()) return;

    const payload = {
      title,
      description,
      price: parseFloat(price),
      price_type: priceType, 
      category_id: category.id, // Ensure this matches serializer expectations
      // Note: Images would typically be sent as FormData here
    };

    try {
      setLoading(true);
      // In a real app with images, use FormData and 'Content-Type': 'multipart/form-data'
      await apiClient.post('/api/services/listings/', payload);
      
      showToast('Gig published successfully!', 'success');
      setTimeout(() => navigation.goBack(), 1500);
    } catch (error) {
      console.log(error.response?.data);
      showToast('Failed to create gig. Check your connection.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'info') => {
    setToast({ visible: true, message, type });
  };

  // --- Components ---

  const Header = () => (
    <View style={styles.headerContainer}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <MaterialCommunityIcons name="arrow-left" size={26} color="#1A1A1A" />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>New Service</Text>
      <View style={{ width: 26 }} /> 
    </View>
  );

  const PriceTypeChip = ({ label, value, icon }) => (
    <TouchableOpacity 
      onPress={() => setPriceType(value)}
      style={[
        styles.chip, 
        priceType === value && styles.chipActive
      ]}
    >
      <MaterialCommunityIcons 
        name={icon} 
        size={18} 
        color={priceType === value ? '#FFF' : '#666'} 
        style={{ marginRight: 6 }}
      />
      <Text style={[styles.chipText, priceType === value && styles.chipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaProvider style={styles.container} edges={['top', 'left', 'right']}>
      <Header />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          
          {/* Section 1: Basic Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What are you offering?</Text>
            
            <TextInput
              label="Service Title"
              placeholder="e.g. Professional Plumbing Repair"
              value={title}
              onChangeText={(t) => { setTitle(t); setErrors({...errors, title: null}) }}
              mode="outlined"
              style={styles.input}
              outlineColor="#E0E0E0"
              activeOutlineColor="#0066CC"
              returnKeyType="next"
              onSubmitEditing={() => setCategoryModalVisible(true)}
              error={!!errors.title}
            />
            {errors.title && <HelperText type="error">{errors.title}</HelperText>}

            {/* Category Trigger */}
            <TouchableOpacity onPress={() => setCategoryModalVisible(true)} activeOpacity={0.7}>
              <View pointerEvents="none">
                <TextInput
                  label="Category"
                  placeholder="Select Category"
                  value={category?.name || ''}
                  mode="outlined"
                  style={styles.input}
                  outlineColor="#E0E0E0"
                  activeOutlineColor="#0066CC"
                  right={<TextInput.Icon icon="chevron-down" />}
                  error={!!errors.category}
                />
              </View>
            </TouchableOpacity>
            {errors.category && <HelperText type="error">{errors.category}</HelperText>}
          </View>

          {/* Section 2: Pricing */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pricing</Text>
            
            <View style={styles.chipContainer}>
              <PriceTypeChip label="Fixed Price" value="FIXED" icon="tag" />
              <PriceTypeChip label="Per Hour" value="HOURLY" icon="clock-outline" />
              <PriceTypeChip label="Negotiable" value="NEGOTIABLE" icon="handshake" />
            </View>

            <TextInput
              ref={priceRef}
              label="Amount"
              value={price}
              onChangeText={(t) => { setPrice(t); setErrors({...errors, price: null}) }}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
              outlineColor="#E0E0E0"
              activeOutlineColor="#0066CC"
              left={<TextInput.Affix text="KES " />}
              error={!!errors.price}
              returnKeyType="next"
              onSubmitEditing={() => descRef.current?.focus()}
            />
            {errors.price && <HelperText type="error">{errors.price}</HelperText>}
          </View>

          {/* Section 3: Details & Media */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Details & Portfolio</Text>
            
            <TextInput
              ref={descRef}
              label="Description"
              placeholder="Tell customers why you are the best choice..."
              value={description}
              onChangeText={(t) => { setDescription(t); setErrors({...errors, description: null}) }}
              mode="outlined"
              multiline
              numberOfLines={5}
              style={[styles.input, styles.textArea]}
              outlineColor="#E0E0E0"
              activeOutlineColor="#0066CC"
              error={!!errors.description}
            />
            {errors.description && <HelperText type="error">{errors.description}</HelperText>}

            {/* Mock Portfolio Upload UI */}
            <TouchableOpacity style={styles.imageUploadBox} onPress={() => showToast('Image picker would open here')}>
              <MaterialCommunityIcons name="camera-plus" size={30} color="#0066CC" />
              <Text style={styles.imageUploadText}>Add Portfolio Images</Text>
            </TouchableOpacity>
          </View>

          <Button
            mode="contained"
            onPress={handleSubmit}
            loading={loading}
            disabled={loading}
            style={styles.submitButton}
            contentStyle={{ paddingVertical: 8 }}
            labelStyle={{ fontSize: 16, fontWeight: 'bold' }}
          >
            Publish Gig
          </Button>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Category Selection Modal */}
      <Portal>
        <Modal 
          visible={categoryModalVisible} 
          onDismiss={() => setCategoryModalVisible(false)}
          contentContainerStyle={styles.modalContent}
        >
          <Text style={styles.modalTitle}>Select Category</Text>
          <FlatList
            data={categories}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity 
                style={styles.categoryItem} 
                onPress={() => {
                  setCategory(item);
                  setErrors({...errors, category: null});
                  setCategoryModalVisible(false);
                }}
              >
                <View style={styles.categoryIconCircle}>
                   {/* If you have icons in your backend response, use them here */}
                  <MaterialCommunityIcons name={item.icon || "shape"} size={20} color="#555" />
                </View>
                <Text style={styles.categoryText}>{item.name}</Text>
                {category?.id === item.id && (
                  <MaterialCommunityIcons name="check" size={20} color="#0066CC" />
                )}
              </TouchableOpacity>
            )}
          />
          <Button onPress={() => setCategoryModalVisible(false)} style={{marginTop: 10}}>
            Cancel
          </Button>
        </Modal>
      </Portal>

      <Snackbar
        visible={toast.visible}
        onDismiss={() => setToast({ ...toast, visible: false })}
        duration={3000}
        style={{ 
          backgroundColor: toast.type === 'error' ? '#D32F2F' : '#388E3C',
          borderRadius: 8,
          margin: 16
        }}
      >
        {toast.message}
      </Snackbar>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 15,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 50,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#FFF',
    fontSize: 15,
  },
  textArea: {
    minHeight: 100,
  },
  // Chips Styling
  chipContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  chipActive: {
    backgroundColor: '#0066CC',
    borderColor: '#0066CC',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  chipTextActive: {
    color: '#FFF',
  },
  // Image Upload
  imageUploadBox: {
    borderWidth: 1.5,
    borderColor: '#0066CC',
    borderStyle: 'dashed',
    borderRadius: 8,
    height: 100,
    backgroundColor: '#F5F9FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  imageUploadText: {
    marginTop: 8,
    color: '#0066CC',
    fontWeight: '600',
  },
  // Modal
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 12,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  categoryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  categoryText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  submitButton: {
    marginTop: 10,
    backgroundColor: '#0066CC',
    borderRadius: 8,
    elevation: 3,
  },
});

export default CreateGigScreen;