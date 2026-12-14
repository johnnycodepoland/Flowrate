import { ScrollView, Text, View, StyleSheet, Image, Pressable, Linking } from "react-native";
import { useState, useEffect, useCallback } from "react";
import { useFonts, Montserrat_700Bold, Montserrat_400Regular } from "@expo-google-fonts/montserrat";
import { Inter_700Bold, Inter_400Regular } from "@expo-google-fonts/inter";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import * as Location from "expo-location";
import { API_URL } from "../config";
import { apiFetch, fetchWithTimeout } from "../api";
import { showError } from "@/utils";
import TrainingRow from "../components/TrainingRow"

export default function Index() {
    const today = new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long" });
    const [day, month] = today.split(" ");
    const [fontLoaded] = useFonts({
        Montserrat_700Bold,
        Montserrat_400Regular,
        Inter_700Bold,
        Inter_400Regular,
    });
    const router = useRouter();
    const [trainings, setTrainings] = useState([]);
    const [fatigue, setFatigue] = useState(null);
    const [weather, setWeather] = useState(null);
    const [missingPersonalBests, setMissingPersonalBests] = useState(false);
    const weatherIconMap = {
        clear: "sunny",
        partly_cloudy: "partly-sunny",
        cloudy: "cloudy",
        fog: "cloud",
        drizzle: "rainy",
        rain: "rainy",
        snow: "snow",
        thunderstorm: "thunderstorm",
        unknown: "help-circle",
    };

    useFocusEffect(
        useCallback(() => {
            apiFetch("/fatigue")
                .then(response => response.ok ? response.json() : null)
                .then(data => { if (data) setFatigue(data.percentage_fatigue) })
                .catch(() => {});
        }, [])
    );

    useFocusEffect(
        useCallback(() => {
            apiFetch("/personal-bests")
                .then(response => response.ok ? response.json() : null)
                .then(data => { if (data) setMissingPersonalBests(!data[200] || !data[400]) })
                .catch(() => {});
        }, [])
    );

    useFocusEffect(
        useCallback(() => {
            apiFetch("/trainings")
                .then(response => response.ok ? response.json() : null)
                .then(data => { if (data) setTrainings(data) })
                .catch(() => showError("Brak połączenia z serwerem"))
        }, [])
    );

    useEffect(() => {
        const fetchWeather = async () => {
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== "granted") return;

                let location = await Location.getLastKnownPositionAsync();
                if (location == null) {
                    location = await Location.getCurrentPositionAsync({ accuracy: Location.LocationAccuracy.Low} );
                }

                if (location == null) return;

                const lat = Math.round(location.coords.latitude * 100) / 100

                const lon = Math.round(location.coords.longitude * 100) / 100

                const res = await fetchWithTimeout(
                    `${API_URL}/weather?lat=${lat}&lon=${lon}`
                );
                if (!res.ok) {
                    throw new Error("weather failed");
                }
                const data = await res.json();
                setWeather(data);
            } catch (e) {
                setWeather(null)
            }
        };

        fetchWeather();
    }, []);

    if (!fontLoaded) {
        return null;
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ flexGrow: 1 }}>
            <Image
                source={require("../assets/images/high-resolution-color-logo(1).png")}
                style={styles.logo}
            />
            <Pressable style={styles.profileButton} onPress={() => router.push("/personal-bests")}>
                <Ionicons name="person-circle-outline" size={32} color="#1A1A1A" />
            </Pressable>
            <View style={styles.topRow}>
                <View style={styles.percentageCircleContainer}>
                    <View style={styles.percentageCircle}>
                        <Text style={styles.percentageText}>{fatigue !== null ? `${Math.round(fatigue)}%` : "..."}</Text>
                        <Text style={styles.fatigueText}>Obciążenie</Text>
                    </View>
                </View>
                <View style={styles.dateBox}>
                    <Text style={styles.dateText}>{day}</Text>
                    <Text style={styles.monthText}>{month}</Text>
                    {weather !== null &&
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 }}>
                            <Ionicons name={weather !== null ? weatherIconMap[weather.condition] : "sunny"} size={16} color="#1A1A1A" />
                            <Text style={styles.weatherText}>{weather !== null ? `${Math.round(weather.temperature)}°C` : "..."}</Text>
                        </View>
                    }
                </View>
            </View>
            {missingPersonalBests && trainings.length > 0 && (
                <Pressable style={styles.missingCard} onPress={() => router.push("/personal-bests")}>
                    <Text style={styles.missingCardText}>Uzupełnij rekordy na 200 i 400m, żeby zacząć liczyć obciążenie</Text>
                    <Ionicons name={"chevron-forward"} size={20} color="#6366F1" />
                </Pressable>
            )}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Ostatnie treningi</Text>
                <Pressable style={styles.plusButton} onPress={() => router.push("/add-training")}>
                    <Text style={styles.plusButtonText}>+</Text>
                </Pressable>
            </View>
            <View style={styles.activityCard}>
                {trainings.length === 0 ? (
                    <>
                        <Text style={styles.emptyText}>Zacznij od pierwszego treningu: wystarczy czas, dystans i RPE</Text>
                        <Pressable style={[styles.primaryButton, { marginTop: 16}]} onPress={() => router.push("/add-training")}>
                            <Text style={styles.primaryButtonText}>Dodaj pierwszy trening</Text>
                        </Pressable>
                    </>
                    )  : trainings.slice(0, 6).map((training, index) => (
                        <TrainingRow key={training.id} training={training} />
                ))}
            </View>
            {trainings.length > 0 &&
                <Pressable onPress={() => router.push("/all-trainings")}>
                    <Text style={styles.seeAllText}> Zobacz wszystkie →</Text>
                </Pressable>
            }
            {weather !== null && (
                <Pressable style={{ marginTop: "auto", marginBottom: 16 }} onPress={() => Linking.openURL("https://open-meteo.com")}>
                    <Text style={styles.openMeteoInfo}>Dane pogodowe: Open-Meteo.com</Text>
                </Pressable>
            )}
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 20,
        backgroundColor: "#FFFFFF"
    },
    logo: {
        width: 672,
        height: 144,
        resizeMode: "contain",
        marginTop: 15,
        marginBottom: -70,
        alignSelf: "center"
    },
    percentageCircleContainer: {
        justifyContent: "center",
        alignItems: "center",
        marginVertical: 24
    },
    percentageCircle: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 8.5,
        borderColor: "#6366F1",
        justifyContent: "center",
        marginTop: 0,
        alignItems: "center"
    },
    percentageText: {
        color: "#1A1A1A",
        fontSize: 45,
        fontFamily: "Montserrat_700Bold",
        includeFontPadding: false,
        lineHeight: 50
    },
    topRow: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 40
    },
    dateText: {
        color: "#1A1A1A",
        fontSize: 48,
        fontFamily: "Montserrat_700Bold"
    },
    weatherText: {
        color: "#1A1A1A",
        fontSize: 19,
        fontFamily: "Montserrat_400Regular"
    },
    fatigueText: {
        color: "#1A1A1A",
        fontSize: 11.5,
        letterSpacing: 1,
        textTransform: "uppercase",
        fontFamily: "Inter_700Bold"
    },
    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 16
    },
    sectionTitle: {
        fontSize: 22,
        color: "#1A1A1A",
        fontFamily: "Montserrat_700Bold"
    },
    plusButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#1A1A1A",
        justifyContent: "center",
        alignItems: "center"
    },
    plusButtonText: {
        color: "#FFFFFF",
        fontSize: 24,
        fontFamily: "Montserrat_700Bold"
    },
    dateBox: {
        justifyContent: "center",
        alignItems: "center"
    },
    activityRow: {
        flexDirection: "row",
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderWidth: 0,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        alignItems: "center"
    },
    activityTitle: {
        flex: 1,
        marginRight: 8,
        color: "#1A1A1A",
        fontSize: 13,
        letterSpacing: 1,
        textTransform: "uppercase",
        fontFamily: "Inter_700Bold",
        marginLeft: 12
    },
    iconBadge: {
        width: 88,
        height: 44,
        borderRadius: 12,
        backgroundColor: "#6366F1",
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "row",
        gap: 6
    },
    iconBadgeText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontFamily: "Montserrat_700Bold"
    },
    activityTime: {
        color: "#1A1A1A",
        fontSize: 13,
        letterSpacing: 1,
        textTransform: "uppercase",
        fontFamily: "Inter_700Bold"
    },
    seeAllText: {
        color: "#6366F1",
        fontSize: 14,
        textAlign: "right",
        marginTop: 10,
        fontFamily: "Montserrat_700Bold"
    },
    activityCard: {
        backgroundColor: "#F5F5F7",
        borderRadius: 20,
        padding: 16,
        gap: 8,
        marginTop: 16
    },
    monthText: {
        fontFamily: "Inter_700Bold",
        textTransform: "uppercase",
        letterSpacing: 1,
        fontSize: 13.5,
        color: "#1A1A1A"
    },
    profileButton: {
        position: "absolute",
        top: 71,
        right: 0
    },
    missingCard: {
        backgroundColor: "#F5F5F7",
        borderRadius: 16,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginBottom: 16
    },
    missingCardText: {
        flex: 1,
        color: "#1A1A1A",
        fontSize: 14,
        fontFamily: "Montserrat_700Bold"
    },
    emptyText: {
        color: "#6B7280",
        textAlign: "center",
        fontSize: 14,
        fontFamily: "Montserrat_400Regular"
    },
    primaryButton: {
        backgroundColor: "#6366F1",
        borderRadius: 16,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 40
    },
    primaryButtonText: {
        color: "#FFFFFF",
        fontSize: 18,
        fontFamily: "Montserrat_700Bold"
    },
    rpeDescription: {
        fontSize: 13,
        letterSpacing: 1,
        opacity: 0.8,
        color: "#FFFFFF",
        fontFamily: "Inter_700Bold"
    },
    openMeteoInfo: {
        fontFamily: "Inter_400Regular",
        fontSize: 10,
        color: "#9CA3AF",
        textAlign: "center"
    }
})