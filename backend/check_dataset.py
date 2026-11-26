
import pandas as pd

# Dataset file ka path
file_path = "dataset/sms+spam+collection/SMSSpamCollection"

# Dataset read karna
data = pd.read_csv(
    file_path,
    sep="\t",
    header=None,
    names=["label", "message"]
)

# Basic information
print("Dataset successfully loaded!")

print("\nFirst 5 messages:")
print(data.head())

print("\nTotal messages:", len(data))

print("\nSpam and Ham count:")
print(data["label"].value_counts())
