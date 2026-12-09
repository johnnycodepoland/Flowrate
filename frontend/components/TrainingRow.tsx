import { Text, View, StyleSheet, Image, Pressable } from "react-native";
import { useRouter} from "expo-router";

export default function TrainingRow({ training }) {
    const router = useRouter();

    return (
        <Pressable key={training.id} style={styles.activityRow} onPress={() => router.push(`/training/${training.id}`)}>
            <View style={styles.iconBadge}>
                <Text style={styles.rpeDescription}>RPE</Text>
                <Text style={styles.iconBadgeText}>{training.RPE}</Text>
            </View>
            <Text style={styles.activityTitle}>{new Date(training.date).toLocaleDateString("pl-PL", { day: "numeric", month: "long"})}</Text>
            <Text style={styles.activityTime}>{training.distance} m</Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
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
    rpeDescription: {
        fontSize: 13,
        letterSpacing: 1,
        opacity: 0.8,
        color: "#FFFFFF",
        fontFamily: "Inter_700Bold"
    }
})
