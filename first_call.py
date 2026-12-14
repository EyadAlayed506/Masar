import os
from dotenv import load_dotenv
from anthropic import Anthropic
import sys
load_dotenv()
sys.stdout.reconfigure(encoding="utf-8")

client = Anthropic(
    api_key=os.getenv("ANTHROPIC_API_KEY")
)


# Send a test request



def translate(text,language="Arabic"):
    message = client.messages.create(
        model="claude-haiku-5-5",
        max_tokens=1000,
        messages=[
            {
                "role": "user",
                "content": f"translate this text:{text} into {language}"
            }
        ]
    )
    # The reply can contain a "thinking" block before the answer, so pick the text block
    return "".join(block.text for block in message.content if block.type == "text")

def chatbot(all_massages):
    message = client.messages.create(
            model="claude-haiku-5-5",
            max_tokens=200,
            messages=all_massages
        )
    return "".join(block.text for block in message.content if block.type == "text")
massages=[]

while True:
    massage=str(input("ask for anything or write stop to terminate: "))
    if massage.lower() =="stop":
        break
    user_prompt={"role":"user","content":massage}
    massages.append(user_prompt)
    assistant_output=chatbot(massages)
    print(assistant_output)
    massages.append({"role": "assistant", "content": assistant_output})

