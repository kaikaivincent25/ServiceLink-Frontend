// screens/PlanSelectionScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons'; // Or 'react-native-vector-icons/MaterialCommunityIcons'
import apiClient from '../../api/client';

const { width } = Dimensions.get('window');

const PlanSelectionScreen = ({ navigation }) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await apiClient.get('/api/payments/plans/');
      setPlans(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = (item) => {
    navigation.navigate('Verification', {
      planId: item.id,
      plan: item,
    });
  };

  // Helper to generate visual icons/features based on plan name
  // You can replace this with actual data from your backend if available
  const getPlanDetails = (tierName) => {
    const lowerTier = tierName?.toLowerCase() || '';
    if (lowerTier.includes('gold') || lowerTier.includes('premium')) {
      return {
        icon: 'crown',
        color: '#F59E0B', // Amber
        features: ['Unlimited Access', 'Priority Support'],
        recommended: true,
      };
    } 
    
    return {
      icon: 'ticket-percent',
      color: '#3B82F6', // Blue
      features: ['Basic Access'],
      recommended: false,
    };
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Unlock Full Access</Text>
      <Text style={styles.headerSubtitle}>
        Choose the plan that works best for you. Change or cancel anytime.
      </Text>
    </View>
  );

  const renderPlan = ({ item }) => {
    const details = getPlanDetails(item.tier);
    const isRecommended = details.recommended;

    return (
      <TouchableOpacity
        style={[
          styles.card,
          isRecommended && styles.recommendedCardBorder
        ]}
        activeOpacity={0.9}
        onPress={() => handleContinue(item)}
      >
        {isRecommended && (
          <View style={styles.recommendedBadge}>
            <Text style={styles.recommendedText}>MOST POPULAR</Text>
          </View>
        )}

        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={[styles.iconContainer, { backgroundColor: `${details.color}20` }]}>
            <MaterialCommunityIcons name={details.icon} size={24} color={details.color} />
          </View>
          <View style={styles.tierInfo}>
            <Text style={styles.tierName}>{item.tier}</Text>
            <Text style={styles.duration}>{item.duration_days} Days Access</Text>
          </View>
          <View>
             <Text style={styles.currency}>KES</Text>
             <Text style={styles.price}>{item.price}</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Features List */}
        <View style={styles.featuresContainer}>
          {details.features.map((feature, index) => (
            <View key={index} style={styles.featureRow}>
              <MaterialCommunityIcons name="check-circle" size={18} color="#10B981" />
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={[styles.button, { backgroundColor: isRecommended ? '#2563EB' : '#1E293B' }]}
          onPress={() => handleContinue(item)}
        >
          <Text style={styles.buttonText}>Choose {item.tier}</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color="#FFF" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Finding best plans...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <FlatList
        data={plans}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderPlan}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A', // Dark Navy Background
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#94A3B8',
    marginTop: 16,
    fontSize: 16,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 30,
    marginTop: 10,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#94A3B8',
    lineHeight: 24,
  },
  /* Card Styles */
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    position: 'relative',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  recommendedCardBorder: {
    borderColor: '#3B82F6', // Highlight border for recommended
    backgroundColor: '#F8FAFC',
  },
  recommendedBadge: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    zIndex: 10,
  },
  recommendedText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tierInfo: {
    flex: 1,
  },
  tierName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'uppercase',
  },
  duration: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 2,
  },
  currency: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'right',
    fontWeight: '600',
  },
  price: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  featuresContainer: {
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureText: {
    marginLeft: 10,
    color: '#334155',
    fontSize: 15,
    fontWeight: '500',
  },
  button: {
    flexDirection: 'row',
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 8,
  },
});

export default PlanSelectionScreen;