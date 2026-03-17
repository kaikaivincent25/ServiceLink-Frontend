import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  TextInput,
  Button,
  ActivityIndicator,
} from 'react-native-paper';
import apiClient from '../../api/client';

const CreateBookingScreen = ({ route, navigation }) => {
  const { serviceId } = route.params;

  const [scheduledDate, setScheduledDate] = useState('');
  const [location, setLocation] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleBooking = async () => {
    if (!scheduledDate || !location || !problemDescription) {
      alert('Please complete all fields');
      return;
    }

    const payload = {
      service: serviceId,
      scheduled_date: scheduledDate,
      location_text: location,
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Book Service</Text>
            <Text style={styles.subtitle}>
              Schedule your service with confidence
            </Text>
          </View>

          <View style={styles.card}>
            <TextInput
              label="Preferred date"
              placeholder="YYYY-MM-DD"
              value={scheduledDate}
              onChangeText={setScheduledDate}
              mode="outlined"
              style={styles.input}
            />

            <TextInput
              label="Service location"
              placeholder="e.g. Nairobi, Westlands"
              value={location}
              onChangeText={setLocation}
              mode="outlined"
              style={styles.input}
            />

            <TextInput
              label="Describe the problem"
              placeholder="Briefly explain what you need done"
              value={problemDescription}
              onChangeText={setProblemDescription}
              mode="outlined"
              multiline
              numberOfLines={4}
              style={[styles.input, styles.textArea]}
            />

            <Button
              mode="contained"
              onPress={handleBooking}
              disabled={loading}
              contentStyle={styles.buttonContent}
              style={styles.button}
            >
              {loading ? (
                <ActivityIndicator animating color="#fff" />
              ) : (
                'Confirm Booking'
              )}
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FB',
  },
  container: {
    padding: 20,
  },
  header: {
    marginBottom: 28,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 120,
  },
  button: {
    marginTop: 10,
    borderRadius: 14,
    backgroundColor: '#2563EB',
  },
  buttonContent: {
    paddingVertical: 12,
  },
});

export default CreateBookingScreen;