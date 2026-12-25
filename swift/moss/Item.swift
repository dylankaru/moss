//
//  Item.swift
//  moss
//
//  Created by Dylan Karunanayake on 25/12/2026.
//

import Foundation
import SwiftData

@Model
final class Item {
    var timestamp: Date
    
    init(timestamp: Date) {
        self.timestamp = timestamp
    }
}
