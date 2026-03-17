// screens/SuccessScreen.js
import React from 'react';
import { View, Text, StyleSheet, Button } from 'react-native';

const SuccessScreen = ({ route, navigation }) => {
  const { plan, receipt, endDate } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Subscription Successful!</Text>
      <Text style={styles.text}>Plan: {plan.tier} ({plan.billing_cycle})</Text>
      <Text style={styles.text}>Receipt: {receipt}</Text>
      <Text style={styles.text}>Expires on: {new Date(endDate).toLocaleDateString()}</Text>
      <Button title="Go to Dashboard" onPress={() => navigation.navigate('PlanSelection')} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  text: { fontSize: 16, marginBottom: 8 },
});

export default SuccessScreen;