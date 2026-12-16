package main

import (
	"log"
	"os"

	"harns-platform/cmd/twin/app"
)

func main() {
	cmd := app.NewTwinCmd()
	if err := cmd.Execute(); err != nil {
		log.Printf("ai-harns-twin exited with error: %v", err)
		os.Exit(1)
	}
}
