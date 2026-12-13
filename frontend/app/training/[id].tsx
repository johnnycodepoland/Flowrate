import { Pressable, StyleSheet, ScrollView, Text, View, Alert } from "react-native";
import { useState, useCallback } from "react"
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFonts, Montserrat_700Bold, Montserrat_400Regular } from "@expo-google-fonts/montserrat";
import { Inter_700Bold, Inter_400Regular } from "@expo-google-fonts/inter";
import { useRouter } from "expo-router";
import { hasAnyTime } from "../../utils"
import { apiFetch } from "../../api";
import { showError } from "../../utils";

export default function TrainingDetails() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [training, setTraining] = useState(null);
    const [expandedIndex, setExpandedIndex] = useState(null);

    useFocusEffect(
        useCallback(() => {
            apiFetch(`/trainings/${id}`)
                .then(response => response.ok ? response.json() : null)
                .then(data => { if (data) setTraining(data) })
                .catch(() => showError("Brak połączenia z serwerem"));
        }, [id])
    );

    const getRepDistance = (task) => {
        let repDistance = 0;
        for (const segment of task.segments) {
            repDistance = repDistance + segment.distance;
        }
        return repDistance;
    }

    const getRepTime = (task) => {
        let repTime = 0;
        for (const segment of task.segments) {
            repTime = repTime + segment.target_time;
        }
        return repTime;
    }

    const toggleExpand = (index) => {
        if (expandedIndex === index) {
            setExpandedIndex(null)
        } else {
            setExpandedIndex(index)
        }
    }

    const [fontLoaded] = useFonts({
        Montserrat_700Bold,
        Montserrat_400Regular,
        Inter_700Bold,
        Inter_400Regular,
    });

    if (!fontLoaded) {
        return null;
    }

    if (!training) {
        return null;
    }

    const formattedDate = new Date(training.date).toLocaleDateString("pl-PL", { day: "numeric", month: "long" });

    const handleDelete = () => {
        apiFetch(`/trainings/${id}`, {
            method: "DELETE"
        })
            .then(() => router.back())
            .catch(() => showError("Brak połączenia z serwerem"));
    };

    const confirmDelete = () => {
        Alert.alert(
            "Usuwanie treningu",
            "Czy na pewno chcesz usunąć ten trening?",
            [
                { text: "Usuń", onPress: handleDelete, style: "destructive" },
                { text: "Anuluj", style: "cancel" },
            ]
        );
    };

    const handleOptionPress = () => {
        Alert.alert(
            "Trening",
            "Co chcesz zrobić?",
            [
                { text: "Edytuj", onPress: () => router.push(`/edit-training/${id}`) },
                { text: "Usuń", onPress: confirmDelete, style: "destructive" },
                { text: "Anuluj", style: "cancel" },
            ]
        );
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.trainingSectionHeader}>
                <Pressable onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={32} color="#1A1A1A" />
                </Pressable>
                <View style={styles.swimmingAndDateSection}>
                    <Text style={styles.pageTittle}>Pływanie</Text>
                    <Text style={styles.pageSubtitle}>{formattedDate}</Text>
                </View>
                <Pressable style={styles.menuButton} onPress={handleOptionPress}>
                    <Ionicons name="ellipsis-horizontal" size={24} color="#1A1A1A" />
                </Pressable>
            </View>
            <View style={styles.heroStat}>
                <Text style={styles.heroNumber}>{training.RPE}</Text>
                <Text style={styles.heroLabel}>RPE sesji</Text>
            </View>
            <View style={styles.statsRow}>
                <View style={styles.statBox}>
                    <View style={styles.statHeader}>
                        <MaterialCommunityIcons name="clock-outline" size={18} color="#1A1A1A" />
                        <Text style={styles.statLabel}>Czas</Text>
                    </View>
                    <Text style={styles.statNumber}>{training.time} min</Text>
                </View>
                <View style={styles.statBox}>
                    <View style={styles.statHeader}>
                        <MaterialCommunityIcons name="map-marker-distance" size={18} color="#1A1A1A" />
                        <Text style={styles.statLabel}>Dystans</Text>
                    </View>
                    <Text style={styles.statNumber}>{training.distance} m</Text>
                </View>
            </View>
            <Text style={styles.sectionTitle}>Serie</Text>
            {training.tasks.length > 0 ? (
                <View style={styles.tasksList}>
                    {training.tasks.map((task, index) => (
                        <Pressable key={index} style={styles.taskCard} onPress={() => toggleExpand(index)}>
                            <Text style={styles.taskTitle}>{task.description}</Text>
                            <View style={styles.taskDetailsRow}>
                                <View style={styles.taskDetailItem}>
                                    <MaterialCommunityIcons name="map-marker-distance" size={18} color="#1A1A1A" />
                                    <Text style={styles.taskDetailText}>{getRepDistance(task)} m</Text>
                                </View>
                                {task.task_break > 0 && (
                                    <View style={styles.taskDetailItem}>
                                        <MaterialCommunityIcons name="pause-circle-outline" size={18} color="#1A1A1A" />
                                        <Text style={styles.taskDetailText}>{task.task_break}s</Text>
                                    </View>
                                )}
                                {hasAnyTime(task) && (
                                    <View style={styles.taskDetailItem}>
                                        <MaterialCommunityIcons name="speedometer" size={18} color="#1A1A1A" />
                                        <Text style={styles.taskDetailText}>{getRepTime(task)}s</Text>
                                    </View>
                                )}
                            </View>
                            {expandedIndex === index && (
                                <View style={styles.segmentsContainer}>
                                    {task.segments.map((segment, position) => (
                                        <View key={segment.position}>
                                            <Text style={styles.segmentText}>{segment.description}: {segment.distance}m, {segment.target_time !== null ? `${segment.target_time}s → ${segment.average_time}s` : `bez czasu`}</Text>
                                            {segment.times && segment.times.length > 0 && (
                                                <Text style={styles.timesText}>{segment.times.join(" · ")}</Text>
                                            )}
                                        </View>
                                    ))}
                                </View>
                            )}
                        </Pressable>
                    ))}
                </View>
            ) : (
                <>
                    <Text style={styles.emptyText}>Dodaj serie z czasami, żeby dokładniej policzyć obciążenie</Text>
                    <Pressable style={styles.secondaryButton} onPress={() => router.push(`/edit-training/${id}?step=2`)}>
                        <Text style={styles.secondaryButtonText}>Dodaj serie</Text>
                    </Pressable>
                </>
            )}
        </ScrollView>
    )
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 70,
        backgroundColor: "#FFFFFF"
    },
    pageTittle: {
        flex: 1,
        marginRight: 8,
        color: "#1A1A1A",
        fontSize: 16,
        letterSpacing: 1,
        textTransform: "uppercase",
        fontFamily: "Inter_700Bold",
        marginLeft: 12
    },
    trainingSectionHeader: {
        alignItems: "center",
        flexDirection: "row"
    },
    swimmingAndDateSection: {
        alignItems: "center",
        flexDirection: "column"
    },
    heroStat: {
        marginTop: 15,
        flexDirection: "column"
    },
    heroNumber: {
        color: "#6366F1",
        fontSize: 40,
        fontFamily: "Montserrat_700Bold"
    },
    heroLabel: {
        color: "#1A1A1A",
        fontSize: 14,
        letterSpacing: 1,
        textTransform: "uppercase",
        fontFamily: "Inter_700Bold"
    },
    pageSubtitle: {
        color: "#1A1A1A",
        fontSize: 16,
        fontFamily: "Montserrat_400Regular"
    },
    statsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 30,
        gap: 12
    },
    statBox: {
        height: 125,
        borderRadius: 20,
        flex: 1,
        backgroundColor: "#F5F5F7",
        padding: 16,
        alignItems: "flex-start"
    },
    statLabel: {
        color: "#1A1A1A",
        fontSize: 12,
        letterSpacing: 1,
        textTransform: "uppercase",
        fontFamily: "Inter_700Bold"
    },
    statHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginBottom: 8
    },
    statNumber: {
        fontFamily: "Montserrat_700Bold",
        color: "#1A1A1A",
        fontSize: 30,
        marginTop: 4
    },
    sectionTitle: {
        marginTop: 30,
        fontSize: 30,
        color: "#1A1A1A",
        fontFamily: "Montserrat_700Bold"
    },
    tasksList: {
        marginTop: 20,
        gap: 8
    },
    taskCard: {
        minHeight: 100,
        backgroundColor: "#F5F5F7",
        borderRadius: 20,
        padding: 16
    },
    taskTitle: {
        color: "#1A1A1A",
        fontSize: 22,
        fontFamily: "Montserrat_700Bold"
    },
    taskDetailsRow: {
        flexDirection: "row",
        gap: 16,
        marginTop: 8
    },
    taskDetailItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4
    },
    taskDetailText: {
        color: "#1A1A1A",
        fontSize: 18,
        fontFamily: "Inter_400Regular"
    },
    menuButton: {
        marginLeft: "auto"
    },
    segmentsContainer: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: "#E0E0E0",
        gap: 4
    },
    segmentText: {
        color: "#6B7280",
        fontSize: 14,
        fontFamily: "Inter_400Regular"
    },
    timesText: {
        color: "#6B7280",
        fontsize: 12,
        fontFamily: "Inter_400Regular",
        marginTop: 2
    },
    emptyText: {
        color: "#6B7280",
        fontFamily: "Inter_400Regular",
        fontSize: 14
    },
    secondaryButton: {
        backgroundColor: "transparent",
        borderWidth: 1.5,
        borderColor: "#6366F1",
        borderRadius: 16,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 12
    },
    secondaryButtonText: {
        color: "#6366F1",
        fontSize: 16,
        fontFamily: "Montserrat_700Bold"
    }
})