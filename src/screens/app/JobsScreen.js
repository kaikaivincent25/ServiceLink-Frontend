import React, { useContext, useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { 
  Text, 
  Card, 
  ActivityIndicator, 
  Button, 
  Chip, 
  Divider, 
  Modal, 
  Portal, 
  TextInput 
} from 'react-native-paper';
import { AuthContext } from '../../context/AuthContext';
import apiClient from '../../api/client';

const JobsScreen = () => {
  const { user } = useContext(AuthContext);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/bookings/jobs/');
      setJobs(response.data);
    } catch (error) {
      console.log('Failed to load jobs', error);
    } finally {
      setLoading(false);
    }
  };

  const submitReview = async () => {
    if (!rating || !comment) {
      Alert.alert("Error", "Please provide both a rating and a comment.");
      return;
    }
    try {
      setLoading(true);
      await apiClient.post('/api/bookings/reviews/', {
        booking: selectedBookingId,
        rating: parseInt(rating),
        comment: comment
      });
      Alert.alert("Success", "Review submitted!");
      setReviewModalVisible(false);
      setComment('');
      setRating('5');
      fetchJobs();
    } catch (error) {
      Alert.alert("Error", error.response?.data?.error || "Failed to submit review");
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

      setJobs((prevJobs) =>
        prevJobs.map((job) =>
          job.id === bookingId ? { ...job, status: response.data.status } : job
        )
      );

      Alert.alert("Success", `Booking ${newStatus.toLowerCase()} successfully.`);
    } catch (error) {
      Alert.alert("Error", error.response?.data?.error || "Failed to update status");
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'REQUESTED': return '#f9a825';
      case 'ACCEPTED': return '#2e7d32';
      case 'COMPLETED': return '#1565c0';
      case 'CANCELED': return '#c62828';
      default: return '#616161';
    }
  };

  const stats = useMemo(() => {
    return {
      requested: jobs.filter(j => j.status === 'REQUESTED').length,
      active: jobs.filter(j => j.status === 'ACCEPTED').length,
      completed: jobs.filter(j => j.status === 'COMPLETED').length,
    };
  }, [jobs]);

  const renderJob = ({ item }) => {
    const isProvider = user?.user_type === 'PROVIDER';
    const customerName = item.customer?.username ?? 'Unknown';
    const providerName = item.service_details?.provider?.username ?? 'Unknown';

    return (
      <Card style={styles.card} mode="elevated">
        <Card.Content>

          <View style={styles.cardHeader}>
            <Text style={styles.title}>
              {item.service_details?.title || "Service Request"}
            </Text>
            <Chip
              style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) }]}
              textStyle={{ color: '#fff', fontWeight: '600' }}
            >
              {item.status}
            </Chip>
          </View>

          <Text style={styles.date}>
            Scheduled: {new Date(item.scheduled_date).toDateString()}
          </Text>

          <Divider style={styles.divider} />

          <Text style={styles.sectionLabel}>Description</Text>
          <Text style={styles.description}>
            {item.problem_description}
          </Text>

          <View style={styles.infoRow}>
            <Text style={styles.metaLabel}>
              {isProvider ? "Customer" : "Provider"}
            </Text>
            <Text style={styles.metaValue}>
              {isProvider ? customerName : providerName}
            </Text>
          </View>

          {item.review && (
            <View style={styles.reviewBox}>
              <Text style={styles.sectionLabel}>Review</Text>
              <Text style={styles.reviewText}>
                ⭐ {item.review.rating}/5
              </Text>
              <Text style={styles.reviewComment}>
                {item.review.comment}
              </Text>
            </View>
          )}

        </Card.Content>

        {isProvider && item.status === 'REQUESTED' && (
          <Card.Actions style={styles.actionsRow}>
            <Button
              mode="outlined"
              textColor="#c62828"
              onPress={() => handleStatusUpdate(item.id, 'CANCELED')}
            >
              Reject
            </Button>
            <Button
              mode="contained"
              buttonColor="#2e7d32"
              onPress={() => handleStatusUpdate(item.id, 'ACCEPTED')}
            >
              Accept
            </Button>
          </Card.Actions>
        )}

        {isProvider && item.status === 'ACCEPTED' && (
          <Card.Actions style={styles.actionsRow}>
            <Button
              mode="contained"
              buttonColor="#1565c0"
              onPress={() => handleStatusUpdate(item.id, 'COMPLETED')}
              style={{ flex: 1 }}
            >
              Mark as Completed
            </Button>
          </Card.Actions>
        )}

        {!isProvider && item.status === 'COMPLETED' && !item.review && (
          <Card.Actions style={styles.actionsRow}>
            <Button
              mode="contained"
              buttonColor="#6200ee"
              onPress={() => {
                setSelectedBookingId(item.id);
                setReviewModalVisible(true);
              }}
              style={{ flex: 1 }}
            >
              Leave a Review
            </Button>
          </Card.Actions>
        )}
      </Card>
    );
  };

  return (
    <SafeAreaProvider style={styles.container}>

      <View style={styles.header}>
        <Text style={styles.screenTitle}>
          {user?.user_type === 'PROVIDER' ? "Job Requests" : "My Bookings"}
        </Text>
        <Text style={styles.subtitle}>
          Track your activity here
        </Text>

        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.requested}</Text>
            <Text style={styles.statLabel}>Requested</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.active}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>
      </View>

      {loading && !reviewModalVisible ? (
        <ActivityIndicator size="large" style={{ marginTop: 40 }} />
      ) : jobs.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No jobs yet</Text>
          <Text style={styles.emptySub}>
            When activity starts, it will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderJob}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Portal>
        <Modal
          visible={reviewModalVisible}
          onDismiss={() => setReviewModalVisible(false)}
          contentContainerStyle={styles.modalStyle}
        >
          <Text style={styles.modalTitle}>Rate this Service</Text>

          <TextInput
            label="Rating (1-5)"
            value={rating}
            onChangeText={setRating}
            keyboardType="numeric"
            style={styles.input}
          />

          <TextInput
            label="Your experience..."
            value={comment}
            onChangeText={setComment}
            multiline
            numberOfLines={4}
            style={styles.input}
          />

          <Button
            mode="contained"
            onPress={submitReview}
            loading={loading}
            style={{ marginTop: 10 }}
          >
            Submit Review
          </Button>
        </Modal>
      </Portal>

    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f5fc' },

  header: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 4,
  },
  screenTitle: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', marginTop: 4 },
  subtitle: { fontSize: 14, color: '#777', marginTop: 4 },

  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f1f3f8',
    marginHorizontal: 4,
    borderRadius: 14,
  },
  statNumber: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 12, color: '#666' },

  card: {
    marginBottom: 18,
    borderRadius: 18,
    backgroundColor: '#ffffff',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8 },
  date: { fontSize: 12, color: '#888', marginTop: 6 },
  divider: { marginVertical: 14 },

  sectionLabel: { fontSize: 12, fontWeight: '600', color: '#666' },
  description: { fontSize: 14, marginTop: 4, color: '#333' },

  infoRow: { marginTop: 12 },
  metaLabel: { fontSize: 12, color: '#777' },
  metaValue: { fontSize: 14, fontWeight: '600', marginTop: 2 },

  reviewBox: {
    marginTop: 14,
    padding: 12,
    backgroundColor: '#eef2ff',
    borderRadius: 12,
  },
  reviewText: { fontSize: 14, fontWeight: '600' },
  reviewComment: { marginTop: 4, fontSize: 13, color: '#444' },

  actionsRow: {
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptySub: { fontSize: 13, color: '#777', marginTop: 6 },

  modalStyle: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 15 },
  input: { marginBottom: 12, backgroundColor: 'transparent' },
});

export default JobsScreen;