import { useState, useEffect, useCallback, useRef } from "react";
import { View, Text, StyleSheet, Pressable, TextInput, Keyboard, TouchableWithoutFeedback, Modal, Alert, BackHandler } from "react-native";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useFonts, Montserrat_700Bold, Montserrat_400Regular } from "@expo-google-fonts/montserrat";
import { Inter_700Bold, Inter_400Regular } from "@expo-google-fonts/inter";
import { Swipeable, ScrollView } from "react-native-gesture-handler";
import DateTimePicker from "@react-native-community/datetimepicker";
import { parseDecimal, hasAnyTime, showError, RPE_LABELS, createLocalId } from "../../utils";
import { apiFetch } from "../../api";

export default function AddTraining() {
    const { id, step: initalStep } = useLocalSearchParams();
    const router = useRouter();
    const [step, setStep] = useState(initalStep === "2" ? 2 : 1);
    const [rpe, setRpe] = useState(5);
    const [date, setDate] = useState(new Date());
    const formattedDate = date.toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [taskDescription, setTaskDescription] = useState("");
    const [taskReps, setTaskReps] = useState("");
    const [taskBreak, setTaskBreak] = useState("");
    const [segmentDescription, setSegmentDescription] = useState("");
    const [distance, setDistance] = useState("");
    const [targetTime, setTargetTime] = useState("");
    const [averageTime, setAverageTime] = useState("");
    const [times, setTimes] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [currentSegments, setCurrentSegments] = useState([]);
    const [timeMode, setTimeMode] = useState("average");
    const [timeInput, setTimeInput] = useState("");
    const [taskModalVisible, setTaskModalVisible] = useState(false);
    const [segmentModalVisible, setSegmentModalVisible] = useState(false);
    const [manualTime, setManualTime] = useState("")
    const [hasTime, setHasTime] = useState(true);
    const [loading, setLoading] = useState(false);
    const [manualDistance, setManualDistance] = useState("");
    const initialSnapshot = useRef<string | null>(null);
    const [fontLoaded] = useFonts({
        Montserrat_700Bold,
        Montserrat_400Regular,
        Inter_700Bold,
        Inter_400Regular,
    });

    const exitScreen = () => {
        router.canGoBack() ? router.back() : router.replace("/");
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(step - 1);
            return;
        }

        if (initialSnapshot.current === JSON.stringify({date, manualTime, manualDistance, rpe, tasks})) {
            exitScreen()
            return;
        }

        Alert.alert(
            "Odrzucić zmiany?",
            "Wpisane zmiany nie zostaną zapisane",
            [
                { text: "Tak", onPress: () => exitScreen(), style: "destructive"},
                { text: "Nie", style: "cancel" },
            ]
        )
    };

    useFocusEffect(
        useCallback(() => {
            const sub = BackHandler.addEventListener("hardwareBackPress", () => {
                handleBack();
                return true;
            });

            return () => sub.remove();
        }, [handleBack])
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

    const handleAddTime = () => {
        if (timeInput.length === 0 || Number.isNaN(parseDecimal(timeInput))) {
            return;
        }
        setTimes([...times, parseDecimal(timeInput)]);
        setTimeInput("");
    };

    const handleRemoveTime = (indexToRemove) => {
        setTimes(times.filter((t, index) => index !== indexToRemove));
    };

    const handleCloseTaskModal = () => {
        setTaskDescription("");
        setTaskReps("");
        setTaskBreak("");
        setCurrentSegments([]);
        setTaskModalVisible(false);
    }

    const handleAddTask = () => {
        const reps = taskReps.trim() === "" ? 1 : Number(taskReps)
        const breakSeconds = taskBreak.trim() === "" ? 0 : Number(taskBreak)

        if (currentSegments.length === 0) {
            Alert.alert(
                "Trening",
                "Nie dodano żadnego odcinka",
                [
                    { text: "Ok", style: "cancel" },
                ]
            );
            return;
        }

        if (taskDescription.trim() === "") {
            showError("Podaj opis serii")
            return;
        }

        if (!(Number(reps) > 0)) {
            showError("Podaj ilość powtórzeń zadania")
            return;
        }

        if (!(Number(breakSeconds) >= 0)) {
            showError("Przerwa nie może być ujemna")
            return;
        }

        const newTask = {
            description: taskDescription,
            task_reps: Number(reps),
            task_break: Number(breakSeconds),
            segments: currentSegments,
            localId: createLocalId()
        };
        const updatedTasks = [...tasks, newTask];
        setTasks(updatedTasks);
        setTaskDescription("");
        setTaskReps("");
        setTaskBreak("");
        setCurrentSegments([]);
        setTaskModalVisible(false);
    };

    const handleAddSegment = () => {
        let segmentAverage = parseDecimal(averageTime);

        if (hasTime && timeMode === "each") {
            if (times.length === 0) {
                Alert.alert(
                    "Czasy",
                    "Nie dodano żadnego czasu",
                    [
                        { text: "Ok", style: "cancel" },
                    ]
                );
                return;
            }
            let sum = 0
            for (const time of times) {
                sum = sum + time
            }
            segmentAverage = Math.round(sum / times.length * 10) / 10;
        }

        if (!(Number(distance) > 0)) {
            showError('Podaj dystans odcinka')
            return;
        }

        if (hasTime && !(parseDecimal(targetTime) > 0)) {
            showError('Podaj docelowy czas albo wybierz "Bez czasu"')
            return;
        }

        if (hasTime && timeMode === "average" && !(parseDecimal(averageTime) > 0)) {
            showError('Podaj średni czas albo wybierz "Bez czasu"')
            return;
        }

        const newSegment = {
            position: currentSegments.length + 1,
            description: segmentDescription,
            distance: Number(distance),
            target_time: hasTime ? parseDecimal(targetTime) : null,
            average_time: hasTime ? segmentAverage : null,
            times: timeMode === "each" && hasTime ? times : null,
            localId: createLocalId()
        };
        const updatedSegments = [...currentSegments, newSegment];
        setCurrentSegments(updatedSegments);
        setSegmentDescription("");
        setDistance("");
        setTargetTime("");
        setAverageTime("");
        setTimes([]);
        setTimeInput("");
        setSegmentModalVisible(false);
        setHasTime(true);
    };

    const handleSave = () => {
        if (loading) return;

        let allTasks = tasks;

        const totalDistance = allTasks.reduce((sum, task) => sum + getRepDistance(task) * task.task_reps, 0);
        const totalTime = allTasks.reduce((sum, task) => sum + (getRepTime(task) + task.task_break) * task.task_reps, 0);

        const enteredTime = Number(manualTime)
        if (manualTime.trim() !== "" && (Number.isNaN(enteredTime) || enteredTime <= 0)) {
            Alert.alert(
                "Czas",
                "Podany czas jest niepoprawny",
                [
                    { text: "Ok", style: "cancel" },
                ]
            );
            return;
        }

        const enteredDistance = Number(manualDistance)
        if (manualDistance.trim() !== "" && (Number.isNaN(enteredDistance) || enteredDistance <= 0)) {
            Alert.alert(
                "Dystans",
                "Podany dystans jest niepoprawny",
                [
                    { text: "Ok", style: "cancel" },
                ]
            );
            return;
        }

        const finalTime = manualTime.trim() !== "" ? Math.round(Number(manualTime)) : Math.round(totalTime / 60)
        const finalDistance = manualDistance.trim() !== "" ? Math.round(Number(manualDistance)) : totalDistance

        if (finalTime <= 0) {
            Alert.alert(
                "Czas",
                "Podaj czas treningu",
                [
                    { text: "Ok", style: "cancel" },
                ]
            );
            return;

        }

        if (finalDistance <= 0) {
            Alert.alert(
                "Dystans",
                "Podaj dystans treningu - nie dodano odcinków",
                [
                    { text: "Ok", style: "cancel" },
                ]
            );
            return;

        }

        const newTraining = {
            date: date.toISOString().split("T")[0],
            time: finalTime,
            distance: finalDistance,
            RPE: rpe,
            tasks: allTasks,
        };

        setLoading(true)

        apiFetch(`/trainings/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newTraining),
        })
            .then((res) => {
                if (!res.ok) {
                    showError("Nie udało się zapisać zmian");
                    return;
                }
                router.back()
            })
            .catch(() => showError("Brak połączenia z serwerem"))
            .finally(() => setLoading(false));
    };

    const handleRemoveTask = (indexToRemove) => {
        setTasks(tasks.filter((_, index) => index !== indexToRemove));
    };

    const handleRemoveSegment = (indexToRemove) => {
        setCurrentSegments(currentSegments.filter((_, index) => index !== indexToRemove)
            .map((segment, index) => ({ ...segment, position: index + 1 })));
    };

    useEffect(() => {
        apiFetch(`/trainings/${id}`)
            .then(response => response.ok ? response.json() : null)
            .then(data => {
                if (!data) return;
                setManualTime(String(data.time));
                setManualDistance(String(data.distance))
                setRpe(data.RPE);
                setDate(new Date(data.date));
                const tasksWithIds = data.tasks.map(task => ({ ...task, localId: createLocalId() }));
                setTasks(tasksWithIds);
                initialSnapshot.current = JSON.stringify({
                    date: new Date(data.date),
                    manualTime: String(data.time),
                    manualDistance: String(data.distance),
                    rpe: data.RPE,
                    tasks: tasksWithIds
                });
            })
            .catch(() => showError("Brak połączenia z serwerem"));
    }, []);

    if (!fontLoaded) {
        return null;
    }

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.container}>
                <View style={styles.addTrainingSectionHeader}>
                    <Pressable onPress={handleBack}>
                        <Ionicons name="chevron-back" size={32} color="#1A1A1A" />
                    </Pressable>
                    <Text style={styles.pageTitle}>Edytuj trening</Text>
                </View>

                {step === 1 && (
                    <>
                        <Text style={styles.label}>Czas treningu (min)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="np. 90"
                            value={manualTime}
                            onChangeText={setManualTime}
                            keyboardType="number-pad"
                            placeholderTextColor="#9CA3AF"
                        />
                        <Text style={styles.hint}>Wyczyść, żeby policzyć z serii</Text>
                        <Text style={styles.label}>Dystans treningu (metry)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="np. 1500"
                            value={manualDistance}
                            onChangeText={setManualDistance}
                            keyboardType="number-pad"
                            placeholderTextColor="#9CA3AF"
                        />
                        <Text style={styles.hint}>Wyczyść, żeby policzyć z serii</Text>
                        <Text style={styles.label}>RPE sesji: {rpe} – {RPE_LABELS[rpe]}</Text>
                        <Slider
                            style={{ width: "100%", height: 40 }}
                            minimumValue={1}
                            maximumValue={10}
                            step={1}
                            value={rpe}
                            onValueChange={setRpe}
                            minimumTrackTintColor="#6366F1"
                            maximumTrackTintColor="#F5F5F7"
                        />
                        <Text style={styles.hint}>Oceń cały trening, najlepiej ~30 min po nim</Text>
                        <Text style={styles.label}>Data treningu</Text>
                        <Pressable style={styles.dateBox} onPress={() => setShowDatePicker(true)}>
                            <Text style={styles.dateText}>{formattedDate}</Text>
                        </Pressable>
                        {showDatePicker && (
                            <DateTimePicker
                                value={date}
                                mode="date"
                                display="default"
                                onValueChange={(event, selectedDate) => {
                                    setShowDatePicker(false);
                                    if (selectedDate) {
                                        setDate(selectedDate);
                                    }
                                }}
                            />
                        )}
                        <Pressable style={[styles.primaryButton, loading && { opacity: 0.5 }]} disabled={loading} onPress={handleSave}>
                            <Text style={styles.primaryButtonText}>{loading ? "Zapisywanie..." : "Zapisz trening"}</Text>
                        </Pressable>
                        <Pressable style={styles.secondaryButton} disabled={loading} onPress={() => setStep(2)}>
                            <Text style={styles.secondaryButtonText}>Edytuj serie</Text>
                        </Pressable>
                        <Text style={styles.hint}>Dodanie serii pozwoli dokładniej ocenić obciążenie</Text>
                    </>
                )}

                {step === 2 && (
                    <>
                        <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
                            <View style={styles.tasksList}>
                                {tasks.map((task, index) => (
                                    <Swipeable
                                        key={task.localId}
                                        renderRightActions={() => (
                                            <Pressable style={styles.deleteAction} onPress={() => handleRemoveTask(index)}>
                                                <Text style={styles.deleteActionText}>Usuń</Text>
                                            </Pressable>
                                        )}
                                    >
                                        <View style={styles.taskCard}>
                                            <Text style={styles.taskTitle}>{task.description}</Text>
                                            <View style={styles.taskDetailsRow}>
                                                <View style={styles.taskDetailItem}>
                                                    <MaterialCommunityIcons name="map-marker-distance" size={18} color="#1A1A1A" />
                                                    <Text style={styles.taskDetailText}>{getRepDistance(task)} m</Text>
                                                </View>
                                                {hasAnyTime(task) && (
                                                    <View style={styles.taskDetailItem}>
                                                        <MaterialCommunityIcons name="speedometer" size={18} color="#1A1A1A" />
                                                        <Text style={styles.taskDetailText}>{getRepTime(task)}s</Text>
                                                    </View>
                                                )}
                                                <View style={styles.taskDetailItem}>
                                                    <MaterialCommunityIcons name="pause-circle-outline" size={18} color="#1A1A1A" />
                                                    <Text style={styles.taskDetailText}>{task.task_break}s</Text>
                                                </View>
                                            </View>
                                        </View>
                                    </Swipeable>
                                ))}
                            </View>
                        </ScrollView>
                        <View style={styles.footer}>
                            <Pressable style={[styles.primaryButton, { marginTop: 0 }]} onPress={() => setTaskModalVisible(true)}>
                                <Text style={styles.primaryButtonText}>Dodaj nową serię</Text>
                            </Pressable>
                            <Pressable style={[styles.primaryButton, { marginTop: 0 }]} onPress={handleSave} disabled={loading}>
                                <Text style={styles.primaryButtonText}>{loading ? "Zapisywanie..." : "Zapisz trening"}</Text>
                            </Pressable>
                        </View>
                        <Modal
                            visible={taskModalVisible}
                            animationType="slide"
                            presentationStyle="pageSheet"
                            onRequestClose={() => setTaskModalVisible(false)}
                        >
                            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                                <View style={styles.modalContent}>
                                    <Pressable onPress={() => handleCloseTaskModal()} style={{ padding: 20, alignSelf: "flex-end" }}>
                                        <Ionicons name="close" size={28} color="#1A1A1A" />
                                    </Pressable>
                                    <Text style={styles.label}>Opis serii</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="np. 8×50 kraul"
                                        value={taskDescription}
                                        onChangeText={setTaskDescription}
                                        placeholderTextColor="#9CA3AF"
                                    />

                                    <Text style={styles.label}>Liczba powtórzeń</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="domyślnie 1"
                                        value={taskReps}
                                        onChangeText={setTaskReps}
                                        keyboardType="number-pad"
                                        placeholderTextColor="#9CA3AF"
                                    />

                                    <Text style={styles.label}>Przerwa między powtórzeniami (s)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="domyślnie 0"
                                        value={taskBreak}
                                        onChangeText={setTaskBreak}
                                        keyboardType="number-pad"
                                        placeholderTextColor="#9CA3AF"
                                    />

                                    <View style={styles.tasksList}>
                                        {currentSegments.map((segment, index) => (
                                            <Swipeable
                                                key={segment.localId}
                                                renderRightActions={() => (
                                                    <Pressable style={styles.deleteAction} onPress={() => handleRemoveSegment(index)}>
                                                        <Text style={styles.deleteActionText}>Usuń</Text>
                                                    </Pressable>
                                                )}
                                            >
                                                <View key={segment.position} style={styles.taskCard}>
                                                    <Text style={styles.taskTitle}>{segment.description}</Text>
                                                    <View style={styles.taskDetailsRow}>
                                                        <View style={styles.taskDetailItem}>
                                                            <MaterialCommunityIcons name="map-marker-distance" size={18} color="#1A1A1A" />
                                                            <Text style={styles.taskDetailText}>{segment.distance} m</Text>
                                                        </View>
                                                        <View style={styles.taskDetailItem}>
                                                            <MaterialCommunityIcons name="speedometer" size={18} color="#1A1A1A" />
                                                            <Text style={styles.taskDetailText}>{segment.target_time !== null ? `${segment.target_time}s → ${segment.average_time}s` : "bez czasu"}</Text>
                                                        </View>
                                                    </View>
                                                </View>
                                            </Swipeable>
                                        ))}
                                    </View>
                                    <Pressable style={styles.primaryButton} onPress={() => setSegmentModalVisible(true)}>
                                        <Text style={styles.primaryButtonText}>Dodaj odcinek</Text>
                                    </Pressable>
                                    <Pressable style={[styles.primaryButton, { marginTop: 12 }]} onPress={handleAddTask}>
                                        <Text style={styles.primaryButtonText}>Zatwierdź</Text>
                                    </Pressable>
                                    <Modal
                                        visible={segmentModalVisible}
                                        animationType="slide"
                                        presentationStyle="pageSheet"
                                        onRequestClose={() => setSegmentModalVisible(false)}
                                    >
                                        <ScrollView style={styles.modalContent} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="on-drag">
                                            <Pressable onPress={() => setSegmentModalVisible(false)} style={{ padding: 20, alignSelf: "flex-end" }}>
                                                <Ionicons name="close" size={28} color="#1A1A1A" />
                                            </Pressable>
                                            <Text style={styles.label}>Opis odcinka (opcjonalnie)</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="np. grzbiet"
                                                value={segmentDescription}
                                                onChangeText={setSegmentDescription}
                                                placeholderTextColor="#9CA3AF"
                                            />

                                            <Text style={styles.label}>Dystans odcinka (m)</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="np. 50"
                                                value={distance}
                                                onChangeText={setDistance}
                                                keyboardType="number-pad"
                                                placeholderTextColor="#9CA3AF"
                                            />
                                            <Text style={styles.hint}>Odcinek = dystans jednego powtórzenia</Text>

                                            <View style={{ flexDirection: "row", gap: 8, marginTop: 20 }}>
                                                <Pressable
                                                    style={[styles.modeButton, hasTime === true && styles.modeButtonActive]}
                                                    onPress={() => setHasTime(true)}>
                                                    <Text style={hasTime === true && { color: "#FFFFFF" }}>Z czasem</Text>
                                                </Pressable>
                                                <Pressable
                                                    style={[styles.modeButton, hasTime === false && styles.modeButtonActive]}
                                                    onPress={() => setHasTime(false)}>
                                                    <Text style={hasTime === false && { color: "#FFFFFF" }}>Bez czasu</Text>
                                                </Pressable>
                                            </View>
                                            <Text style={styles.hint}>Nogi, ręce, inne style → Bez czasu</Text>

                                            {hasTime && (
                                                <>
                                                    <Text style={styles.label}>Docelowy czas powtórzenia (s)</Text>
                                                    <TextInput
                                                        style={styles.input}
                                                        placeholder="np. 30"
                                                        value={targetTime}
                                                        onChangeText={setTargetTime}
                                                        keyboardType="decimal-pad"
                                                        placeholderTextColor="#9CA3AF"
                                                    />

                                                    <View style={{ flexDirection: "row", gap: 8, marginTop: 20 }}>
                                                        <Pressable
                                                            style={[styles.modeButton, timeMode === "average" && styles.modeButtonActive]}
                                                            onPress={() => setTimeMode("average")}>
                                                            <Text style={timeMode === "average" && { color: "#FFFFFF" }}>Średni</Text>
                                                        </Pressable>
                                                        <Pressable
                                                            style={[styles.modeButton, timeMode === "each" && styles.modeButtonActive]}
                                                            onPress={() => setTimeMode("each")}>
                                                            <Text style={timeMode === "each" && { color: "#FFFFFF" }}>Każde powtórzenie</Text>
                                                        </Pressable>
                                                    </View>

                                                    {timeMode === "average" && (
                                                        <>
                                                            <Text style={styles.label}>Średni czas powtórzenia (s)</Text>
                                                            <TextInput
                                                                style={styles.input}
                                                                placeholder="np. 31"
                                                                value={averageTime}
                                                                onChangeText={setAverageTime}
                                                                keyboardType="decimal-pad"
                                                                placeholderTextColor="#9CA3AF"
                                                            />
                                                        </>
                                                    )}
                                                    {timeMode === "each" && (
                                                        <>
                                                            <View style={{ flexDirection: "row", gap: 8, alignItems: "center", marginTop: 20 }}>
                                                                <TextInput
                                                                    style={[styles.input, { flex: 1 }]}
                                                                    placeholder="czas powtórzenia, np. 32"
                                                                    value={timeInput}
                                                                    onChangeText={setTimeInput}
                                                                    keyboardType="decimal-pad"
                                                                    placeholderTextColor="#9CA3AF"
                                                                />
                                                                <Pressable style={[styles.primaryButton, { marginTop: 0, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12 }]} onPress={handleAddTime}>
                                                                    <Text style={styles.primaryButtonText}>Dodaj</Text>
                                                                </Pressable>
                                                            </View>
                                                            {times.length > 0 && (
                                                                <>
                                                                    <View style={styles.timesList}>
                                                                        {times.map((t, index) => (
                                                                            <Pressable key={index} style={styles.timeChip} onPress={() => handleRemoveTime(index)}>
                                                                                <Text>{t}s ✕</Text>
                                                                            </Pressable>
                                                                        ))}
                                                                    </View>
                                                                </>
                                                            )}
                                                        </>
                                                    )}
                                                </>
                                            )}
                                            <Pressable style={[styles.primaryButton, { marginTop: 12 }]} onPress={handleAddSegment}>
                                                <Text style={styles.primaryButtonText}>Zatwierdź</Text>
                                            </Pressable>
                                        </ScrollView>
                                    </Modal>
                                </View>
                            </TouchableWithoutFeedback>
                        </Modal>
                    </>
                )}
            </View>
        </TouchableWithoutFeedback>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 70,
        backgroundColor: "#FFFFFF"
    },
    addTrainingSectionHeader: {
        flexDirection: "row"
    },
    pageTitle: {
        fontSize: 32,
        color: "#1A1A1A",
        fontFamily: "Montserrat_700Bold",
        marginBottom: 20
    },
    label: {
        color: "#1A1A1A",
        fontSize: 18,
        fontFamily: "Montserrat_700Bold",
        marginTop: 20,
        marginBottom: 8
    },
    dateText: {
        color: "#1A1A1A",
        fontSize: 18,
        fontFamily: "Montserrat_400Regular"
    },
    dateBox: {
        backgroundColor: "#F5F5F7",
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 14,
        alignSelf: "flex-start"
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
    },
    input: {
        backgroundColor: "#F5F5F7",
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
        fontSize: 16,
        fontFamily: "Montserrat_400Regular",
        color: "#1A1A1A"
    },
    tasksList: {
        marginTop: 20,
        gap: 8
    },
    taskCard: {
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
    deleteAction: {
        backgroundColor: "#FF3B30",
        justifyContent: "center",
        alignItems: "center",
        width: 80,
        borderRadius: 20
    },
    deleteActionText: {
        color: "#FFFFFF",
        fontFamily: "Montserrat_700Bold"
    },
    modalContent: {
        flex: 1,
        paddingHorizontal: 20,
        backgroundColor: "#FFFFFF"
    },
    modeButton: {
        backgroundColor: "#F5F5F7",
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 14
    },
    modeButtonActive: {
        backgroundColor: "#6366F1"
    },
    timesList: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        marginTop: 12
    },
    timeChip: {
        backgroundColor: "#F5F5F7",
        borderRadius: 12,
        paddingVertical: 6,
        paddingHorizontal: 12
    },
    hint: {
        fontSize: 12,
        color: "#888",
        marginTop: 4,
        fontFamily: "Inter_400Regular"
    },
    footer: {
        paddingBottom: 40,
        gap: 12
    }
})