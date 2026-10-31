import RazorpayCheckout from 'react-native-razorpay';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { mobileApi } from './src/api/client';
import { AccountScreen, CartScreen, HomeScreen, ProductScreen } from './src/screens/StoreScreens';
import { MobileProvider, useMobileStore } from './src/store/MobileStore';
import { Product } from './src/types';

function MobileApp() {
  const { cart, user, token, pricing, couponCode, placeOrder } = useMobileStore();
  const [activeTab, setActiveTab] = useState<'home' | 'cart' | 'account'>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  const checkout = async () => {
    if (!user || !token) {
      setActiveTab('account');
      Alert.alert('Sign in required', 'Create an account or sign in before checkout.');
      return;
    }
    if (!cart.length) return;
    setCheckoutBusy(true);
    try {
      const paymentOrder = await mobileApi.createPaymentOrder(token, cart, couponCode || undefined);
      const payment = await RazorpayCheckout.open({
        key: paymentOrder.keyId,
        amount: paymentOrder.order.amount,
        currency: paymentOrder.order.currency,
        name: 'FashionKart',
        description: 'FashionKart mobile order',
        order_id: paymentOrder.order.id,
        prefill: { name: user.name, email: user.email, contact: user.phone },
        theme: { color: '#2874F0' },
      });
      await mobileApi.verifyPayment(payment);
      await placeOrder('RAZORPAY_UPI', {
        paymentId: payment.razorpay_payment_id,
        razorpayOrderId: payment.razorpay_order_id,
      });
      setActiveTab('account');
      Alert.alert('Order confirmed', 'Your payment was verified and your order is now being prepared.');
    } catch (error) {
      Alert.alert('Checkout unavailable', error instanceof Error ? error.message : 'Payment was cancelled or could not be verified.');
    } finally {
      setCheckoutBusy(false);
    }
  };

  if (selectedProduct) return <SafeAreaView style={styles.safe}><ProductScreen key={selectedProduct.id} product={selectedProduct} onBack={() => setSelectedProduct(null)} /></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><View><Text style={styles.logo}>FashionKart</Text><Text style={styles.headerSubtitle}>{user ? `Hi, ${user.name.split(' ')[0]}` : 'Premium fashion, made easy'}</Text></View><Text style={styles.cartCount}>{pricing.itemsCount} items</Text></View>
      <View style={styles.content}>
        {activeTab === 'home' && <HomeScreen onSelectProduct={setSelectedProduct} />}
        {activeTab === 'cart' && <CartScreen onCheckout={checkout} />}
        {activeTab === 'account' && <AccountScreen />}
      </View>
      <View style={styles.tabBar}>
        <TabButton label="Shop" active={activeTab === 'home'} onPress={() => setActiveTab('home')} />
        <TabButton label={`Cart${cart.length ? ` (${cart.length})` : ''}`} active={activeTab === 'cart'} onPress={() => setActiveTab('cart')} />
        <TabButton label="Account" active={activeTab === 'account'} onPress={() => setActiveTab('account')} />
      </View>
      {checkoutBusy && <View style={styles.busy}><Text style={styles.busyText}>Opening secure Razorpay checkout…</Text></View>}
    </SafeAreaView>
  );
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable style={styles.tab} onPress={onPress}><Text style={[styles.tabText, active && styles.activeTabText]}>{label}</Text></Pressable>;
}

export default function App() {
  return <SafeAreaProvider><StatusBar style="dark" /><MobileProvider><MobileApp /></MobileProvider></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { color: '#10233F', fontSize: 21, fontWeight: '900' },
  headerSubtitle: { color: '#64748B', fontSize: 11, marginTop: 2 },
  cartCount: { color: '#2874F0', fontWeight: '800', fontSize: 12 },
  content: { flex: 1 },
  tabBar: { height: 64, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  tabText: { color: '#64748B', fontSize: 12, fontWeight: '700' },
  activeTabText: { color: '#2874F0' },
  busy: { position: 'absolute', left: 16, right: 16, bottom: 80, backgroundColor: '#10233F', borderRadius: 12, padding: 14 },
  busyText: { color: '#FFF', textAlign: 'center', fontWeight: '700' },
});
