import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
} from 'react-native';

import {
  Text,
  Searchbar,
  ActivityIndicator,
  Card,
  Avatar,
  Chip,
  Divider,
  Button,
  useTheme,
} from 'react-native-paper';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import apiClient from '../../api/client';

const CategoryListingsScreen = ({ route, navigation }) => {
  const { categoryId, categoryName } = route.params;
  const theme = useTheme();

  const [services, setServices] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // ---------------- LOGIC (UNCHANGED) ----------------
  const fetchServices = async () => {
    const catId = Number(categoryId);

    if (![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(catId)) {
      setServices([]);
      return;
    }

    try {
      setLoading(true);
      const response = await apiClient.get(`/api/services/listings/?category=${catId}`);
      setServices(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const filteredServices = Array.isArray(services)
    ? services.filter(service =>
        service.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];
  // --------------------------------------------------

  const getInitials = (name) => (name ? name.charAt(0).toUpperCase() : '?');

  const renderService = ({ item }) => (
    <Card style={styles.card}>
      {/* Tappable area: View provider profile */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() =>
          navigation.navigate('ProviderProfile', {
            providerId: item.provider.id,
          })
        }
      >
        <Card.Content>
          {/* Category + Price */}
          <View style={styles.topRow}>
            <Chip
              icon="tag-outline"
              compact
              style={styles.categoryChip}
              textStyle={styles.categoryChipText}
            >
              {item.category.name}
            </Chip>

            {item.price_type === 'NEGOTIABLE' ? (
              <Text style={styles.negotiableText}>Negotiable</Text>
            ) : (
              <Text style={styles.priceText}>KES {item.price}</Text>
            )}
          </View>

          {/* Service title */}
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>

          {/* Description */}
          <Text style={styles.description} numberOfLines={2}>
            {item.description || 'No description provided.'}
          </Text>

          {/* Provider row */}
          <View style={styles.providerRow}>
            <Avatar.Text
              size={36}
              label={getInitials(item.provider.username)}
              style={{ backgroundColor: theme.colors.primary }}
              color="#fff"
            />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={styles.providerName} numberOfLines={1}>
                {item.provider.username}
              </Text>
              <Text style={styles.viewProfileText}>View provider profile</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color="#999" />
          </View>
        </Card.Content>
      </TouchableOpacity>

      <Divider />

      {/* Action row: Book service */}
      <View style={styles.actionRow}>
        <Button
          mode="contained"
          icon="calendar-check"
          onPress={() =>
            navigation.navigate('CreateBooking', {
              providerId: item.provider.id,
              serviceId: item.id,
            })
          }
          style={styles.bookButton}
          contentStyle={{ height: 44 }}
          labelStyle={{ fontWeight: '700' }}
        >
          Book Service
        </Button>
      </View>
    </Card>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#F5F7FA" />

        <View style={styles.headerContainer}>
          <Text style={styles.screenTitle}>{categoryName}</Text>
          <Text style={styles.subTitle}>Choose a service and compare providers</Text>
        </View>

        <Searchbar
          placeholder="Search services..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          elevation={0}
        />

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#0066CC" />
            <Text style={{ marginTop: 10, color: '#888' }}>Loading listings...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredServices}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderService}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="clipboard-text-off-outline" size={60} color="#ccc" />
                <Text style={styles.emptyText}>No services found in this category.</Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

export default CategoryListingsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e3e8ee',
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  subTitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  searchBar: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    height: 50,
  },
  searchInput: {
    fontSize: 15,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryChip: {
    backgroundColor: '#F0F4FF',
    height: 26,
  },
  categoryChipText: {
    fontSize: 11,
    color: '#0066CC',
    fontWeight: '600',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  providerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  viewProfileText: {
    fontSize: 12,
    color: '#777',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0066CC',
  },
  negotiableText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#27ae60',
  },
  actionRow: {
    padding: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FAFAFA',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  bookButton: {
    borderRadius: 10,
    backgroundColor: '#0066CC',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 50,
  },
  emptyText: {
    marginTop: 10,
    color: '#999',
    fontSize: 16,
  },
});
