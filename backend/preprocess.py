
import pandas as pd
from nltk.corpus import stopwords

# Step 1: Dataset file path
file_path = "dataset/sms+spam+collection/SMSSpamCollection"

# Step 2: Read dataset
data = pd.read_csv(
    file_path,
    sep="\t",
    header=None,
    names=["label", "message"]
)

print("Dataset successfully loaded!")

# Step 3: Convert labels into numerical values
data["label"] = data["label"].map({
    "ham": 0,
    "spam": 1
})

# Step 4: Check missing values
print("\nMissing values:")
print(data.isnull().sum())

# Step 5: Check duplicate rows
print("\nDuplicate rows:", data.duplicated().sum())

# Step 6: Remove duplicate rows
data = data.drop_duplicates()

print("\nDataset after removing duplicates:", len(data))

# Step 7: Convert messages into lowercase
data["cleaned_message"] = data["message"].str.lower()

# Step 8: Remove punctuation
data["cleaned_message"] = data["cleaned_message"].str.replace(
    r'[^\w\s]', ' ', regex=True
)

# Step 9: Remove extra spaces
data["cleaned_message"] = data["cleaned_message"].str.replace(
    r'\s+', ' ', regex=True
).str.strip()

# Step 10: Load English stopwords
stop_words = set(stopwords.words("english"))

# Step 11: Remove stopwords
data["cleaned_message"] = data["cleaned_message"].apply(
    lambda message: " ".join(
        word for word in message.split()
        if word not in stop_words
    )
)

# Step 12: Display cleaned messages
print("\nOriginal and Cleaned Messages:")
print(data[["message", "cleaned_message"]].head())

# Step 13: Display final dataset information
print("\nFinal Dataset Shape:", data.shape)

print("\nFinal Spam and Ham Count:")
print(data["label"].value_counts())
