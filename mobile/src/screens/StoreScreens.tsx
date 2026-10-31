import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { assetUrl } from '../api/client';
import { useMobileStore } from '../store/MobileStore';
import { Product } from '../types';

const colors = {
  blue: '#2874F0',
  ink: '#10233F',
  muted: '#64748B',
  border: '#E2E8F0',
  background: '#F8FAFC',
};

function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const price = Math.round(product.basePrice * (1 - product.discountPercent / 100));
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Image source={{ uri: assetUrl(product.images[0]) }} style={styles.productImage} />
      <View style={styles.cardBody}>
        <Text style={styles.brand}>{product.brand}</Text>
        <Text numberOfLines={2} style={styles.productTitle}>{product.title}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>₹{price.toLocaleString('en-IN')}</Text>
          <Text style={styles.discount}>{product.discountPercent}% off</Text>
        </View>
        <Text style={styles.rating}>★ {product.rating} · {product.ratingCount} ratings</Text>
      </View>
    </Pressable>
  );
}

export function HomeScreen({ onSelectProduct }: { onSelectProduct: (product: Product) => void }) {
  const { products, loading, error, refresh } = useMobileStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const categories = ['All', 'Men', 'Women', 'Sneakers', 'Footwear', 'Ethnic Wear'];
  const filteredProducts = useMemo(() => products.filter(product => {
    const matchesCategory = category === 'All' || product.category === category || product.gender === category;
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery = !normalizedQuery || `${product.title} ${product.brand} ${product.description}`.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  }), [category, products, query]);

  if (loading && products.length === 0) return <ActivityIndicator color={colors.blue} style={styles.loader} />;
  if (error && products.length === 0) return (
    <View style={styles.centered}>
      <Text style={styles.error}>{error}</Text>
      <Pressable style={styles.primaryButton} onPress={refresh}><Text style={styles.primaryButtonText}>Retry</Text></Pressable>
    </View>
  );

  return (
    <FlatList
      data={filteredProducts}
      numColumns={2}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.list}
      columnWrapperStyle={styles.column}
      ListHeaderComponent={<>
        <Text style={styles.heading}>Find your everyday style</Text>
        <Text style={styles.subtitle}>Curated fashion, delivered across India.</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search jackets, sneakers, kurtas..." placeholderTextColor="#94A3B8" style={styles.search} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categories.map(item => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.category, category === item && styles.activeCategory]}><Text style={[styles.categoryText, category === item && styles.activeCategoryText]}>{item}</Text></Pressable>)}
        </ScrollView>
        <Text style={styles.sectionTitle}>{category === 'All' ? 'Trending now' : category}</Text>
      </>}
      renderItem={({ item }) => <ProductCard product={item} onPress={() => onSelectProduct(item)} />}
      ListEmptyComponent={<Text style={styles.empty}>No products match that search.</Text>}
    />
  );
}

export function ProductScreen({ product, onBack }: { product: Product; onBack: () => void }) {
  const { addToCart } = useMobileStore();
  const [variantId, setVariantId] = useState(product.variants[0]?.id || '');
  const variant = product.variants.find(item => item.id === variantId) || product.variants[0];
  const price = Math.round(product.basePrice * (1 - product.discountPercent / 100)) + (variant?.additionalPrice || 0);
  return (
    <ScrollView contentContainerStyle={styles.detail}>
      <Pressable onPress={onBack}><Text style={styles.back}>‹ Back to catalog</Text></Pressable>
      <Image source={{ uri: assetUrl(product.images[0]) }} style={styles.heroImage} />
      <Text style={styles.brand}>{product.brand}</Text>
      <Text style={styles.detailTitle}>{product.title}</Text>
      <Text style={styles.rating}>★ {product.rating} · {product.ratingCount} ratings</Text>
      <Text style={styles.detailPrice}>₹{price.toLocaleString('en-IN')}</Text>
      <Text style={styles.mrp}>MRP ₹{product.basePrice.toLocaleString('en-IN')} · inclusive of all taxes</Text>
      <Text style={styles.label}>Select size</Text>
      <View style={styles.variantRow}>
        {product.variants.map(item => <Pressable key={item.id} disabled={item.stockQuantity === 0} onPress={() => setVariantId(item.id)} style={[styles.variant, item.id === variant?.id && styles.activeVariant, item.stockQuantity === 0 && styles.disabledVariant]}><Text style={styles.variantText}>{item.size}</Text></Pressable>)}
      </View>
      <Text style={styles.description}>{product.description}</Text>
      <Pressable style={styles.primaryButton} onPress={() => { addToCart(product.id, variant?.id || ''); onBack(); }}><Text style={styles.primaryButtonText}>Add to cart · ₹{price.toLocaleString('en-IN')}</Text></Pressable>
    </ScrollView>
  );
}

export function CartScreen({ onCheckout }: { onCheckout: () => Promise<void> }) {
  const { cart, products, pricing, updateQuantity, removeFromCart, couponCode, applyCoupon } = useMobileStore();
  const [couponInput, setCouponInput] = useState(couponCode || '');
  const [couponMessage, setCouponMessage] = useState('');
  const items = cart.map(item => ({ item, product: products.find(product => product.id === item.productId), variant: products.find(product => product.id === item.productId)?.variants.find(variant => variant.id === item.variantId) })).filter(entry => entry.product && entry.variant);

  const handleCoupon = async () => {
    try {
      await applyCoupon(couponInput);
      setCouponMessage('Coupon applied.');
    } catch (error) {
      setCouponMessage(error instanceof Error ? error.message : 'Coupon could not be applied.');
    }
  };

  if (cart.length === 0) return <View style={styles.centered}><Text style={styles.emptyTitle}>Your cart is waiting for you</Text><Text style={styles.subtitle}>Add a product from the catalog to start checkout.</Text></View>;
  return (
    <ScrollView contentContainerStyle={styles.cart}>
      <Text style={styles.heading}>Your cart</Text>
      <Text style={styles.subtitle}>{pricing.itemsCount} item{pricing.itemsCount === 1 ? '' : 's'}</Text>
      {items.map(({ item, product, variant }) => <View key={item.variantId} style={styles.cartItem}>
        <Image source={{ uri: assetUrl(product!.images[0]) }} style={styles.cartImage} />
        <View style={styles.cartInfo}><Text style={styles.brand}>{product!.brand}</Text><Text numberOfLines={2} style={styles.productTitle}>{product!.title}</Text><Text style={styles.mutedText}>Size {variant!.size}</Text><View style={styles.quantityRow}><Pressable onPress={() => updateQuantity(item.variantId, item.quantity - 1)} style={styles.quantity}><Text>−</Text></Pressable><Text style={styles.quantityText}>{item.quantity}</Text><Pressable onPress={() => updateQuantity(item.variantId, item.quantity + 1)} style={styles.quantity}><Text>+</Text></Pressable><Pressable onPress={() => removeFromCart(item.variantId)}><Text style={styles.remove}>Remove</Text></Pressable></View></View>
      </View>)}
      <View style={styles.couponRow}><TextInput value={couponInput} onChangeText={setCouponInput} placeholder="Coupon code" autoCapitalize="characters" style={styles.couponInput} /><Pressable onPress={handleCoupon} style={styles.applyButton}><Text style={styles.applyText}>Apply</Text></Pressable></View>
      {!!couponMessage && <Text style={styles.mutedText}>{couponMessage}</Text>}
      <View style={styles.summary}><SummaryRow label="Subtotal" value={pricing.subtotal} /><SummaryRow label="Coupon discount" value={-pricing.discount} /><SummaryRow label="Delivery" value={pricing.shipping} /><View style={styles.totalRow}><Text style={styles.totalLabel}>Total</Text><Text style={styles.total}>₹{pricing.finalTotal.toLocaleString('en-IN')}</Text></View></View>
      <Pressable style={styles.primaryButton} onPress={onCheckout}><Text style={styles.primaryButtonText}>Pay securely · ₹{pricing.finalTotal.toLocaleString('en-IN')}</Text></Pressable>
    </ScrollView>
  );
}

function SummaryRow({ label, value }: { label: string; value: number }) {
  return <View style={styles.summaryRow}><Text style={styles.mutedText}>{label}</Text><Text style={styles.mutedText}>{value < 0 ? `−₹${Math.abs(value).toLocaleString('en-IN')}` : `₹${value.toLocaleString('en-IN')}`}</Text></View>;
}

export function AccountScreen() {
  const { user, orders, login, register, logout } = useMobileStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const submit = async () => {
    try {
      if (mode === 'login') await login(identity, password);
      else await register({ name, phone, email, password });
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to authenticate');
    }
  };

  if (!user) return <ScrollView contentContainerStyle={styles.account} keyboardShouldPersistTaps="handled"><Text style={styles.heading}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</Text><Text style={styles.subtitle}>Sign in to view orders and checkout securely.</Text>{mode === 'register' && <><TextInput value={name} onChangeText={setName} placeholder="Full name" style={styles.input} /><TextInput value={phone} onChangeText={setPhone} placeholder="Phone number" keyboardType="phone-pad" style={styles.input} /><TextInput value={email} onChangeText={setEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" style={styles.input} /></>}{mode === 'login' && <TextInput value={identity} onChangeText={setIdentity} placeholder="Email or phone" autoCapitalize="none" style={styles.input} />}<TextInput value={password} onChangeText={setPassword} placeholder="Password (8+ characters)" secureTextEntry style={styles.input} /><Pressable style={styles.primaryButton} onPress={submit}><Text style={styles.primaryButtonText}>{mode === 'login' ? 'Sign in' : 'Create account'}</Text></Pressable>{!!message && <Text style={styles.error}>{message}</Text>}<Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')}><Text style={styles.link}>{mode === 'login' ? 'Create a new account' : 'I already have an account'}</Text></Pressable></ScrollView>;

  return <ScrollView contentContainerStyle={styles.account}><View style={styles.accountHeader}><View><Text style={styles.heading}>{user.name}</Text><Text style={styles.subtitle}>{user.email}</Text></View><Pressable onPress={logout}><Text style={styles.link}>Sign out</Text></Pressable></View><Text style={styles.sectionTitle}>My orders</Text>{orders.length === 0 ? <Text style={styles.empty}>No orders yet.</Text> : orders.map(order => <View key={order.id} style={styles.order}><View><Text style={styles.orderNumber}>{order.orderNumber}</Text><Text style={styles.mutedText}>{order.orderStatus} · {order.paymentStatus}</Text></View><Text style={styles.price}>₹{order.totalAmount.toLocaleString('en-IN')}</Text></View>)}</ScrollView>;
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  column: { gap: 12 },
  loader: { flex: 1, paddingTop: 80 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  heading: { color: colors.ink, fontSize: 26, fontWeight: '800', marginBottom: 4 },
  subtitle: { color: colors.muted, fontSize: 14, marginBottom: 16 },
  search: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: '#FFF', paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12, color: colors.ink },
  categoryRow: { gap: 8, paddingBottom: 18 },
  category: { borderRadius: 20, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#FFF' },
  activeCategory: { backgroundColor: colors.blue, borderColor: colors.blue },
  categoryText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  activeCategoryText: { color: '#FFF' },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', marginBottom: 12 },
  card: { flex: 1, maxWidth: '50%', backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  productImage: { width: '100%', height: 170, backgroundColor: '#E2E8F0' },
  cardBody: { padding: 10 },
  brand: { color: colors.blue, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', marginBottom: 4 },
  productTitle: { color: colors.ink, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  price: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  discount: { color: '#059669', fontSize: 10, fontWeight: '800' },
  rating: { color: '#64748B', fontSize: 11, marginTop: 5 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 24 },
  emptyTitle: { color: colors.ink, fontSize: 19, fontWeight: '800', marginBottom: 8 },
  error: { color: '#BE123C', textAlign: 'center', marginVertical: 12 },
  primaryButton: { backgroundColor: colors.blue, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  primaryButtonText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  detail: { padding: 16, paddingBottom: 32 },
  back: { color: colors.blue, fontWeight: '700', marginBottom: 14 },
  heroImage: { width: '100%', height: 350, borderRadius: 18, backgroundColor: '#E2E8F0', marginBottom: 16 },
  detailTitle: { color: colors.ink, fontSize: 24, lineHeight: 31, fontWeight: '800', marginBottom: 8 },
  detailPrice: { color: colors.ink, fontSize: 24, fontWeight: '900', marginTop: 16 },
  mrp: { color: colors.muted, fontSize: 12, marginTop: 4 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '800', marginTop: 24, marginBottom: 10 },
  variantRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  variant: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, minWidth: 56, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12 },
  activeVariant: { borderColor: colors.blue, backgroundColor: '#EFF6FF' },
  disabledVariant: { opacity: 0.35 },
  variantText: { color: colors.ink, fontWeight: '700', fontSize: 12 },
  description: { color: '#475569', fontSize: 14, lineHeight: 22, marginTop: 24 },
  cart: { padding: 16, paddingBottom: 32 },
  cartItem: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 10, marginBottom: 10 },
  cartImage: { width: 90, height: 110, borderRadius: 10, backgroundColor: '#E2E8F0' },
  cartInfo: { flex: 1, paddingLeft: 12 },
  mutedText: { color: colors.muted, fontSize: 12 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  quantity: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  quantityText: { color: colors.ink, fontWeight: '800' },
  remove: { color: '#BE123C', fontSize: 11, fontWeight: '700', marginLeft: 4 },
  couponRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  couponInput: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, color: colors.ink },
  applyButton: { backgroundColor: '#E0EDFF', borderRadius: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: colors.blue, fontWeight: '800' },
  summary: { backgroundColor: '#FFF', borderRadius: 14, borderWidth: 1, borderColor: colors.border, marginTop: 18, padding: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, marginTop: 4 },
  totalLabel: { color: colors.ink, fontWeight: '900', fontSize: 16 },
  total: { color: colors.ink, fontWeight: '900', fontSize: 17 },
  account: { padding: 16, paddingBottom: 32 },
  accountHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 26 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, color: colors.ink, backgroundColor: '#FFF', marginBottom: 10 },
  link: { color: colors.blue, fontWeight: '800', textAlign: 'center', marginTop: 16 },
  order: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 14, marginBottom: 10 },
  orderNumber: { color: colors.ink, fontWeight: '800', marginBottom: 5 },
});
