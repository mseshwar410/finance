import React, { useState, useMemo, useRef } from 'react';
import { Modal, View, Text, TouchableOpacity, Linking, Alert, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { ArrowLeft, X, MapPin, Navigation, Phone, CheckCircle, Maximize2, LocateFixed } from 'lucide-react-native';
import * as Location from 'expo-location';
import tw from 'twrnc';
import { getCustomerCoords } from '../utils/mapUtils';

const CustomerMapModalContent = React.memo(function CustomerMapModalContent({ visible, customers = [], onClose, onCollectClick, title, isDark = false }) {
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [isLocating, setIsLocating] = useState(false);
    const webViewRef = useRef(null);

    const customersWithGps = useMemo(() => {
        return (customers || [])
            .map((cust) => {
                const coords = getCustomerCoords(cust);
                const totalLoan = (cust.loanAmount || 0) + (cust.interestAmount || 0);
                const paid = cust.paidAmount !== undefined ? cust.paidAmount : (cust.status === 'PAID' ? cust.collectedAmount : 0);
                const balance = cust.balanceAmount !== undefined ? cust.balanceAmount : Math.max(0, totalLoan - paid);

                return {
                    ...cust,
                    coords,
                    paidAmountDisplay: paid,
                    balanceAmountDisplay: balance,
                };
            })
            .filter((cust) => cust.coords !== null);
    }, [customers]);

    const mapHtml = useMemo(() => {
        if (customersWithGps.length === 0) return '';

        const markersData = customersWithGps.map((cust) => ({
            id: cust.id || cust.accountNo,
            name: cust.name || 'Customer',
            accountNo: cust.accountNo || '',
            lat: cust.coords.lat,
            lng: cust.coords.lng,
            status: cust.status || 'PENDING',
            dueAmount: cust.dueAmount || 0,
            paidAmount: cust.paidAmountDisplay || 0,
            balanceAmount: cust.balanceAmountDisplay || 0,
        }));

        const avgLat = markersData.reduce((sum, m) => sum + m.lat, 0) / markersData.length;
        const avgLng = markersData.reduce((sum, m) => sum + m.lng, 0) / markersData.length;

        const bgColor = isDark ? '#0f172a' : '#f8fafc';
        const labelBg = isDark ? '#1e293b' : '#ffffff';
        const labelText = isDark ? '#f8fafc' : '#0f172a';
        const labelBorder = isDark ? '#334155' : '#cbd5e1';

        return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background: ${bgColor}; }
          .leaflet-control-container .leaflet-routing-container-hide { display: none; }
          .leaflet-touch .leaflet-control-attribution { display: none; }
          .leaflet-div-icon { background: transparent !important; border: none !important; }

          /* Marker Box Container */
          .marker-box {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-end;
            cursor: pointer;
            width: 140px;
          }

          /* Name Pill Tag directly above the pin */
          .marker-name-tag {
            background: ${labelBg};
            color: ${labelText};
            border: 1.5px solid ${labelBorder};
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-weight: 800;
            font-size: 10.5px;
            padding: 3px 9px;
            border-radius: 14px;
            box-shadow: 0 3px 8px rgba(0,0,0,0.22);
            white-space: nowrap;
            max-width: 135px;
            overflow: hidden;
            text-overflow: ellipsis;
            text-transform: uppercase;
            margin-bottom: 2px;
            text-align: center;
          }

          /* Red Teardrop Location Pin Marker */
          .pin-icon-red {
            width: 24px;
            height: 24px;
            background: #dc2626;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 2px solid #ffffff;
            box-shadow: 0 3px 6px rgba(0,0,0,0.35);
            position: relative;
            margin-bottom: 4px;
          }

          .pin-icon-red::after {
            content: '';
            width: 7px;
            height: 7px;
            background: #ffffff;
            border-radius: 50%;
            position: absolute;
            top: 6.5px;
            left: 6.5px;
          }

          /* Green Teardrop Location Pin Marker for Paid */
          .pin-icon-green {
            width: 24px;
            height: 24px;
            background: #16a34a;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 2px solid #ffffff;
            box-shadow: 0 3px 6px rgba(0,0,0,0.35);
            position: relative;
            margin-bottom: 4px;
          }

          .pin-icon-green::after {
            content: '';
            width: 7px;
            height: 7px;
            background: #ffffff;
            border-radius: 50%;
            position: absolute;
            top: 6.5px;
            left: 6.5px;
          }

          /* My Location Blue Marker */
          .user-location-tag {
            background: #2563eb;
            color: #ffffff;
            border: 1.5px solid #1d4ed8;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-weight: 900;
            font-size: 10px;
            padding: 3px 9px;
            border-radius: 14px;
            box-shadow: 0 3px 8px rgba(37,99,235,0.45);
            white-space: nowrap;
            margin-bottom: 2px;
          }

          .user-pin {
            width: 22px;
            height: 22px;
            background: #2563eb;
            border-radius: 50%;
            border: 3px solid #ffffff;
            box-shadow: 0 0 0 4px rgba(37,99,235,0.35), 0 3px 6px rgba(0,0,0,0.3);
            margin-bottom: 4px;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const map = L.map('map', { zoomControl: false }).setView([${avgLat}, ${avgLng}], 14);

          const isDarkMode = ${isDark ? 'true' : 'false'};
          const tileUrl = isDarkMode
            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
            : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

          L.tileLayer(tileUrl, {
            maxZoom: 19
          }).addTo(map);

          const markers = ${JSON.stringify(markersData)};
          const bounds = L.latLngBounds();

          markers.forEach(m => {
            const isPaid = m.status === 'PAID';
            const pinClass = isPaid ? 'pin-icon-green' : 'pin-icon-red';
            
            const customIcon = L.divIcon({
              className: '',
              html: \`
                <div class="marker-box">
                  <div class="marker-name-tag">\${m.name}</div>
                  <div class="\${pinClass}"></div>
                </div>
              \`,
              iconSize: [140, 52],
              iconAnchor: [70, 52]
            });

            const marker = L.marker([m.lat, m.lng], { icon: customIcon }).addTo(map);
            bounds.extend([m.lat, m.lng]);

            marker.on('click', function() {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SELECT_CUSTOMER', id: m.id }));
            });
          });

          if (markers.length > 1) {
            map.fitBounds(bounds, { padding: [40, 40] });
          }

          let userMarker = null;
          window.setUserLocation = function(lat, lng) {
            if (userMarker) {
              userMarker.setLatLng([lat, lng]);
            } else {
              const userIcon = L.divIcon({
                className: '',
                html: \`
                  <div class="marker-box">
                    <div class="user-location-tag">MY LOCATION</div>
                    <div class="user-pin"></div>
                  </div>
                \`,
                iconSize: [120, 52],
                iconAnchor: [60, 52]
              });
              userMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 1000 }).addTo(map);
            }
            map.flyTo([lat, lng], 16, { animate: true, duration: 1.5 });
          };
        </script>
      </body>
      </html>
    `;
    }, [customersWithGps, isDark]);

    const handleWebViewMessage = (event) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'SELECT_CUSTOMER') {
                const found = customersWithGps.find((c) => String(c.id || c.accountNo) === String(data.id));
                if (found) {
                    setSelectedCustomer(found);
                }
            }
        } catch (e) {
            console.error('WebView message parse error:', e);
        }
    };

    const handleLocateMe = async () => {
        setIsLocating(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(
                    'Permission Denied',
                    'Please enable location access in Settings → Apps → Vasool Note to view your location on the map.'
                );
                return;
            }
            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const { latitude, longitude } = pos.coords;

            webViewRef.current?.injectJavaScript(`
        if (window.setUserLocation) {
          window.setUserLocation(${latitude}, ${longitude});
        }
        true;
      `);
        } catch (err) {
            Alert.alert('GPS Error', 'Could not get your current location. Please try again.');
        } finally {
            setIsLocating(false);
        }
    };

    const handleOpenNavigation = (coords) => {
        if (!coords) return;
        const url = `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
        Linking.openURL(url).catch(() => Alert.alert('Error', 'Unable to open Google Maps.'));
    };

    const handleCall = (phone) => {
        if (phone) {
            Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Call', `Calling ${phone}`));
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="none"
            transparent={false}
            onRequestClose={() => {
                setSelectedCustomer(null);
                onClose();
            }}
        >
            <View style={tw`flex-1 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
                {/* Header matching screenshot design: ← Customer Map */}
                <View style={tw`flex-row justify-between items-center px-4 py-3 border-b ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <View style={tw`flex-row items-center gap-3 flex-1`}>
                        <TouchableOpacity
                            onPress={() => {
                                setSelectedCustomer(null);
                                onClose();
                            }}
                            style={tw`p-1 rounded-full`}
                        >
                            <ArrowLeft color={isDark ? '#f8fafc' : '#0f172a'} size={22} />
                        </TouchableOpacity>
                        <Text style={tw`text-base font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`} numberOfLines={1}>
                            {title || 'Customer Map'}
                        </Text>
                    </View>

                    <TouchableOpacity
                        onPress={() => {
                            setSelectedCustomer(null);
                            onClose();
                        }}
                        style={tw`w-9 h-9 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-100'} justify-center items-center`}
                    >
                        <Maximize2 color={isDark ? '#94a3b8' : '#64748b'} size={18} />
                    </TouchableOpacity>
                </View>

                {/* Map View */}
                {customersWithGps.length > 0 ? (
                    <View style={tw`flex-1 relative`}>
                        <WebView
                            ref={webViewRef}
                            originWhitelist={['*']}
                            source={{ html: mapHtml }}
                            onMessage={handleWebViewMessage}
                            style={tw`flex-1`}
                            javaScriptEnabled={true}
                            domStorageEnabled={true}
                        />

                        {/* My Location Floating Action Button */}
                        <TouchableOpacity
                            style={tw`absolute top-4 right-4 w-11 h-11 rounded-full ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} border justify-center items-center shadow-lg`}
                            onPress={handleLocateMe}
                            disabled={isLocating}
                        >
                            {isLocating ? (
                                <ActivityIndicator size="small" color="#2563eb" />
                            ) : (
                                <LocateFixed color="#2563eb" size={20} />
                            )}
                        </TouchableOpacity>

                        {/* Bottom floating count pill as shown in photo: "2 customers on map" */}
                        {!selectedCustomer && (
                            <View style={tw`absolute bottom-6 left-0 right-0 items-center pointer-events-none`}>
                                <View style={tw`bg-white dark:bg-slate-800 px-6 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 shadow-xl`}>
                                    <Text style={tw`text-xs font-black ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                        {customersWithGps.length} customer{customersWithGps.length !== 1 ? 's' : ''} on map
                                    </Text>
                                </View>
                            </View>
                        )}

                        {/* Selected Customer Card matching photo layout */}
                        {selectedCustomer ? (
                            <View style={tw`absolute top-1/3 left-5 right-5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} rounded-3xl p-5 border shadow-2xl`}>
                                {/* Header Row: Red Location Pin + Customer Name */}
                                <View style={tw`flex-row justify-between items-start mb-1.5`}>
                                    <View style={tw`flex-row items-center gap-2 flex-1 mr-2`}>
                                        <MapPin color="#ef4444" size={20} style={tw`mt-0.5`} />
                                        <Text style={tw`text-base font-black ${isDark ? 'text-slate-50' : 'text-slate-900'} flex-1`} numberOfLines={1}>
                                            {selectedCustomer.name}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        onPress={() => setSelectedCustomer(null)}
                                        style={tw`w-7 h-7 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'} justify-center items-center`}
                                    >
                                        <X color={isDark ? '#cbd5e1' : '#64748b'} size={14} />
                                    </TouchableOpacity>
                                </View>

                                {/* Subtitle / Details: Paid & Balance (Green font for Balance as in photo) */}
                                <View style={tw`flex-row items-center gap-3 mb-4 pl-7 flex-wrap`}>
                                    <Text style={tw`text-xs font-black text-emerald-600 dark:text-emerald-400`}>
                                        Balance: ₹{(selectedCustomer.balanceAmountDisplay || 0).toLocaleString('en-IN')}
                                    </Text>
                                    <Text style={tw`text-xs font-extrabold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
                                        Paid: ₹{(selectedCustomer.paidAmountDisplay || 0).toLocaleString('en-IN')}
                                    </Text>
                                </View>

                                {/* Big Full-Width Grey Rounded Action Button: Open in Maps */}
                                <TouchableOpacity
                                    style={tw`w-full h-12 rounded-full ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'} border justify-center items-center flex-row gap-2 mb-2 shadow-sm`}
                                    onPress={() => handleOpenNavigation(selectedCustomer.coords)}
                                >
                                    <Navigation color={isDark ? '#94a3b8' : '#475569'} size={16} />
                                    <Text style={tw`text-sm font-black ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                                        Open in Maps
                                    </Text>
                                </TouchableOpacity>

                                {/* Secondary Row: Call & Collect Buttons */}
                                <View style={tw`flex-row items-center gap-2 mt-1`}>
                                    {selectedCustomer.phone ? (
                                        <TouchableOpacity
                                            style={tw`flex-1 h-10 rounded-xl bg-sky-600 flex-row justify-center items-center gap-1.5 shadow-sm`}
                                            onPress={() => handleCall(selectedCustomer.phone)}
                                        >
                                            <Phone color="#ffffff" size={14} />
                                            <Text style={tw`text-white font-black text-xs uppercase`}>Call</Text>
                                        </TouchableOpacity>
                                    ) : null}

                                    <TouchableOpacity
                                        style={tw`flex-1 h-10 rounded-xl bg-emerald-600 flex-row justify-center items-center gap-1.5 shadow-sm`}
                                        onPress={() => {
                                            const target = selectedCustomer;
                                            setSelectedCustomer(null);
                                            onClose();
                                            onCollectClick(target);
                                        }}
                                    >
                                        <CheckCircle color="#ffffff" size={14} />
                                        <Text style={tw`text-white font-black text-xs uppercase`}>Collect</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : null}
                    </View>
                ) : (
                    <View style={tw`flex-1 justify-center items-center p-6`}>
                        <View style={tw`w-16 h-16 rounded-full bg-rose-500/10 justify-center items-center mb-4`}>
                            <MapPin color="#f43f5e" size={32} />
                        </View>
                        <Text style={tw`text-base font-black ${isDark ? 'text-slate-100' : 'text-slate-900'} text-center mb-2`}>
                            No GPS Coordinates Found
                        </Text>
                        <Text style={tw`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} text-center max-w-xs leading-relaxed`}>
                            None of the customers on this route have GPS location tagged yet.
                        </Text>
                    </View>
                )}
            </View>
        </Modal>
    );
});

function CustomerMapModal(props) {
    if (!props.visible) return null;
    return <CustomerMapModalContent {...props} />;
}

export default React.memo(CustomerMapModal);
