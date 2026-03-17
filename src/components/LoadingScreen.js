import React from 'react';
import { View, Image, Text, ActivityIndicator, StyleSheet } from 'react-native';

const LoadingScreen = () => {
  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/logo.png')} // put your logo here
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.text}>ServiceLink</Text>
      <ActivityIndicator size="large" color="#0066CC" style={{ marginTop: 20 }} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex:1,
    justifyContent:'center',
    alignItems:'center',
    backgroundColor:'#fff',
  },
  logo:{
    width:150,
    height:150,
  },
  text:{
    fontSize:24,
    fontWeight:'bold',
    color:'#0066CC',
    marginTop:10,
  }
});

export default LoadingScreen;
