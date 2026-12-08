import {Alert} from "react-native";

let localIdCounter = 0

export const parseDecimal = (text) => {
    const changedText = text.replace(",", ".")
    return Number(changedText)
};

export const hasAnyTime = (task) => {
    for (const segment of task.segments) {
        if (segment.target_time !== null) {
            return true;
        }
    }
    return false;
};

export const showError = (message) => {
    Alert.alert("Błąd", message)
};

export const parseTime = (text) => {
    const changedText = text.replace(",",".")

    if (changedText.includes(":")) {
        const changedTextSplit = changedText.split(":")

        if (changedTextSplit.length !== 2 || Number(changedTextSplit[1]) >= 60) {
            return NaN
        }

        const timeInSeconds = Number(changedTextSplit[0]) * 60 + Number(changedTextSplit[1])

        return timeInSeconds;
    }

    return Number(changedText)
};

export const formatTime = (seconds) => {
    if (seconds < 60) {
        return String(seconds).replace(".",",")
    }

    const minutes = Math.floor(seconds / 60)

    const rest = seconds - minutes * 60

    const restRound = Math.round(rest * 100) / 100

    if (restRound < 10) {
        const finalTime = `${minutes}:0${restRound}`

        return finalTime.replace(".",",")
    }

    const finalTime = `${minutes}:${restRound}`

    return finalTime.replace(".",",")
};

export const RPE_LABELS = {
    1: "bardzo, bardzo lekko",
    2: "lekko",
    3: "umiarkowanie",
    4: "dość ciężko",
    5: "ciężko",
    6: "ciężko+",
    7: "bardzo ciężko",
    8: "bardzo ciężko+",
    9: "prawie maksymalnie",
    10: "maksymalnie"
};

export const createLocalId = () => {
    localIdCounter += 1
    return localIdCounter
}

export const formatLocalDate = (date) => {
    const year = date.getFullYear()

    const month = date.getMonth() + 1

    const day = date.getDate()

    const monthWithzero = String(month).padStart(2, "0")

    const dayWithZero = String(day).padStart(2, "0")

    return `${year}-${monthWithzero}-${dayWithZero}`
}